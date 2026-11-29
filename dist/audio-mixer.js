'use strict';

// Rendering-side audio only. No timers, randomness or gameplay state live here.
class DFAudioMixer {
  constructor(context,config,buffers=new Map()){
    this.context=context;
    this.config=config;
    this.buffers=buffers;
    this.pending=new Map();
    this.retryAfter=new Map();
    this.fading=new Set();
    this.voices=new Set();
    this.lastPlayed=new Map();
    this.duckUntil=0;
    this.enabled=true;
    this.master=context.createGain();
    this.master.gain.value=config.master;
    this.limiter=context.createDynamicsCompressor();
    this.master.connect(this.limiter);
    this.limiter.connect(context.destination);
    this.groups={};
    for(const [name,volume] of Object.entries(config.groups)){
      const gain=context.createGain();
      gain.gain.value=volume;
      gain.connect(this.master);
      this.groups[name]=gain;
    }
  }

  async load(name){
    if(this.buffers.has(name))return this.buffers.get(name);
    if(this.pending.has(name))return this.pending.get(name);
    if(this.context.currentTime<(this.retryAfter.get(name)||0))return;
    const spec=this.config.samples[name];
    if(!spec)return;
    const request=(async()=>{
      const response=await fetch(spec.url);
      if(!response.ok)throw new Error('Audio unavailable: '+spec.url);
      const buffer=await this.context.decodeAudioData(await response.arrayBuffer());
      this.buffers.set(name,buffer);
      return buffer;
    })();
    this.pending.set(name,request);
    try{return await request;}
    catch(error){
      this.retryAfter.set(name,this.context.currentTime+this.config.retrySeconds);
      throw error;
    }finally{this.pending.delete(name);}
  }

  preload(){
    return Promise.allSettled(Object.keys(this.config.samples).filter(name=>this.config.samples[name].preload!==false).map(name=>this.load(name)));
  }

  setEnabled(value){
    this.enabled=value;
    this.master.gain.value=value?this.config.master:0;
    if(!value)this.stopAll();
  }

  stop(voice,fade=this.config.fade){
    if(voice.stopping)return;
    voice.stopping=true;
    const now=this.context.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setValueAtTime(voice.gain.gain.value,now);
    voice.gain.gain.linearRampToValueAtTime(0,now+fade);
    voice.source.stop(now+fade);
    this.voices.delete(voice);
    if(fade>0)this.fading.add(voice);
  }

  stopKey(key){
    for(const voice of this.voices)if(voice.key===key)this.stop(voice);
  }

  stopAll(ambientFade=0,keepRewards=false){
    if(!ambientFade){
      for(const voice of this.fading){
        voice.gain.gain.cancelScheduledValues(this.context.currentTime);
        voice.gain.gain.value=0;
        voice.source.stop(this.context.currentTime);
      }
      this.fading.clear();
    }
    for(const voice of this.voices){
      if(keepRewards && voice.carry && voice.group==='rewards')continue;
      this.stop(voice,voice.group==='ambience' ? ambientFade:0);
    }
    this.lastPlayed.clear();
    this.duckUntil=0;
    this.update();
  }

  spatial(point,listener){
    if(!point || !listener)return {volume:1,pan:0};
    const dx=point.x-listener.x,dy=point.y-listener.y;
    const distance=Math.hypot(dx,dy);
    return {
      volume:Math.max(0,1-distance/this.config.audibleDistance),
      pan:Math.max(-1,Math.min(1,dx/this.config.panDistance))
    };
  }

  update(){
    const now=this.context.currentTime;
    for(const voice of this.voices){
      if(voice.lease && now>voice.until)this.stop(voice);
    }
    const duck=now<this.duckUntil?this.config.duck.gain:1;
    for(const [name,gain] of Object.entries(this.groups)){
      const volume=this.config.groups[name]*(['weapons','world','rewards','ambience','music'].includes(name)?duck:1);
      gain.gain.setTargetAtTime(volume,now,this.config.fade);
    }
  }

  play(name,options={},listener){
    const spec=this.config.samples[name];
    if(!spec || !this.enabled || this.context.state!=='running')return false;
    const buffer=this.buffers.get(name);
    // Loading never replays a stale shot after a pause, mute or room change.
    if(!buffer){void this.load(name).catch(()=>{});return false;}
    const now=this.context.currentTime;
    if(spec.group==='rewards'){
      if(!spec.exclusive && [...this.voices].some(voice=>voice.exclusive))return false;
      if(spec.exclusive)for(const voice of this.voices)if(voice.group==='rewards')this.stop(voice);
    }
    const spatial=this.spatial(options.point,listener);
    if(!spatial.volume)return false;
    const existing=options.key && [...this.voices].find(v=>v.key===options.key && !v.stopping);
    if(existing){
      existing.until=now+spec.lease;
      existing.gain.gain.setTargetAtTime(spec.gain*(options.gain??1)*spatial.volume,now,spec.fadeIn||this.config.fade);
      if(existing.pan)existing.pan.pan.value=spatial.pan;
      return true;
    }
    if(now-(this.lastPlayed.get(name)??-Infinity)<(spec.cooldown||0))return false;
    const matching=[...this.voices].filter(v=>v.name===name);
    if(matching.length>=(spec.max||4))return false;
    if(this.voices.size>=this.config.maxVoices){
      const oldest=[...this.voices].find(v=>v.group!=='threats');
      if(!oldest)return false;
      this.stop(oldest);
    }
    if(spec.group==='threats'){
      this.duckUntil=Math.max(this.duckUntil,now+(options.warning||this.config.duck.seconds));
      this.update();
    }
    this.lastPlayed.set(name,now);
    const source=this.context.createBufferSource();
    const gain=this.context.createGain();
    const start=now+(options.delay||0);
    const offset=Math.min(options.offset??spec.offset??0,buffer.duration);
    const duration=Math.min(options.duration??spec.duration??buffer.duration,buffer.duration-offset);
    if(duration<=0)return false;
    source.buffer=buffer;
    const rate=options.rate || 1;
    source.playbackRate.value=rate;
    const end=start+duration/rate;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(spec.gain*(options.gain??1)*spatial.volume,start+Math.min(spec.fadeIn||this.config.attack,duration/3));
    const group=spec.group;
    source.connect(gain);
    let pan;
    if(this.context.createStereoPanner){
      pan=this.context.createStereoPanner();pan.pan.value=spatial.pan;
      gain.connect(pan);pan.connect(this.groups[group]);
    }else gain.connect(this.groups[group]);
    const voice={name,source,gain,pan,group,carry:!!options.carry,exclusive:!!spec.exclusive,key:options.key,lease:spec.lease,until:now+(spec.lease||0)};
    this.voices.add(voice);
    source.onended=()=>{
      this.voices.delete(voice);this.fading.delete(voice);source.disconnect();gain.disconnect();pan?.disconnect();
    };
    if(spec.lease && options.key){
      source.loop=true;source.loopStart=spec.loopStart;source.loopEnd=spec.loopEnd;
      source.start(start,offset);
    }else{
      gain.gain.setValueAtTime(spec.gain*(options.gain??1)*spatial.volume,Math.max(start+this.config.attack,end-this.config.fade));
      gain.gain.linearRampToValueAtTime(0,end);
      source.start(start,offset,duration);
    }
    return true;
  }

  tone(from,to,duration,volume,type='triangle'){
    if(!this.enabled || this.context.state!=='running')return;
    const source=this.context.createOscillator(),gain=this.context.createGain();
    const now=this.context.currentTime;
    source.type=type;
    source.frequency.setValueAtTime(from,now);
    source.frequency.exponentialRampToValueAtTime(to,now+duration);
    gain.gain.setValueAtTime(volume,now);
    gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    source.connect(gain);gain.connect(this.groups.threats);
    const voice={source,gain,group:'threats'};
    if(this.voices.size>=this.config.maxVoices){
      const old=[...this.voices].find(v=>v.group!=='threats');
      if(old)this.stop(old);else return;
    }
    this.voices.add(voice);
    source.onended=()=>{this.voices.delete(voice);this.fading.delete(voice);source.disconnect();gain.disconnect();};
    source.start();source.stop(now+duration);
    if(type==='sawtooth' || type==='square'){
      this.duckUntil=Math.max(this.duckUntil,now+this.config.duck.seconds);
      this.update();
    }
  }
}
globalThis.DFAudioMixer=DFAudioMixer;
