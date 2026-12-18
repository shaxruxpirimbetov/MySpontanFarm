let players=null;
const F={low:require('../../assets/snd/low.wav'),mid:require('../../assets/snd/mid.wav'),high:require('../../assets/snd/high.wav'),top:require('../../assets/snd/top.wav')};
export function initSound(){
  try{const {createAudioPlayer,setAudioModeAsync}=require('expo-audio');
    try{setAudioModeAsync&&setAudioModeAsync({playsInSilentMode:true})}catch(e){}
    players={};for(const k in F)players[k]=createAudioPlayer(F[k])}catch(e){players=null}}
export function beep(f=520,d=.12){
  if(!players)return;try{const k=f<260?'low':f<600?'mid':f<850?'high':'top';const p=players[k];p.seekTo(0);p.play()}catch(e){}}
