import React,{useEffect,useRef} from 'react';
import {View,Text,Pressable,Animated,Easing,Dimensions} from 'react-native';
import Svg,{Defs,LinearGradient,RadialGradient,Stop,Rect,Circle,Path,G,Line,ClipPath} from 'react-native-svg';
import {tr} from '../game/game';
export function Icon({size=120}){
  const rays=[];for(let k=0;k<8;k++){const a=k*Math.PI/4,c=Math.cos(a),s=Math.sin(a);rays.push(<Line key={k} x1={92+c*17} y1={28+s*17} x2={92+c*24} y2={28+s*24} stroke="#ffb703" strokeWidth="3.5" strokeLinecap="round"/>)}
  return <Svg width={size} height={size} viewBox="0 0 120 120"><Defs><LinearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#7fd0ff"/><Stop offset="1" stopColor="#e3f7ff"/></LinearGradient><ClipPath id="ic"><Rect width="120" height="120" rx="27"/></ClipPath></Defs>
   <G clipPath="url(#ic)"><Rect width="120" height="120" fill="url(#ig)"/>{rays}<Circle cx="92" cy="28" r="13" fill="#ffd23f"/><Path d="M0 90Q34 62 70 80T120 72V120H0Z" fill="#62c443"/><Path d="M0 102Q44 84 120 98V120H0Z" fill="#46a62c"/><Path d="M29 60L56 33 83 60Z" fill="#7b2a25"/><Rect x="34" y="58" width="44" height="34" fill="#d63c31"/><Rect x="47" y="70" width="18" height="22" fill="#fff3dc"/><Path d="M47 70l18 22M65 70l-18 22" stroke="#d63c31" strokeWidth="2.4"/><Circle cx="56" cy="52" r="4" fill="#fff3dc"/></G></Svg>}
let dead=false;
export default function Splash({onDone,W,H}){dead=false;
  const m=Math.min(W,H);
  const ic=useRef(new Animated.Value(0)).current,bar=useRef(new Animated.Value(0)).current,sub=useRef(new Animated.Value(0)).current,fl=useRef(new Animated.Value(0)).current,out=useRef(new Animated.Value(1)).current;
  const name=[...'MySpontanFarm'];const L=useRef(name.map(()=>new Animated.Value(0))).current;
  const c1=useRef(new Animated.Value(0)).current,c2=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    const anims=[];const run=(a,cb)=>{anims.push(a);a.start(cb);return a};
    run(Animated.timing(ic,{toValue:1,duration:1000,easing:Easing.out(Easing.back(2)),useNativeDriver:true}),()=>{if(!dead)run(Animated.loop(Animated.sequence([Animated.timing(fl,{toValue:1,duration:1100,useNativeDriver:true}),Animated.timing(fl,{toValue:0,duration:1100,useNativeDriver:true})])))});
    L.forEach((v,i)=>run(Animated.timing(v,{toValue:1,duration:550,delay:800+i*70,easing:Easing.out(Easing.back(2)),useNativeDriver:true})));
    run(Animated.timing(sub,{toValue:1,duration:600,delay:2000,useNativeDriver:true}));
    run(Animated.timing(bar,{toValue:1,duration:2900,easing:Easing.linear,useNativeDriver:false}));
    run(Animated.loop(Animated.timing(c1,{toValue:1,duration:14000,easing:Easing.linear,useNativeDriver:true})));
    run(Animated.loop(Animated.timing(c2,{toValue:1,duration:20000,easing:Easing.linear,useNativeDriver:true})));
    const t=setTimeout(end,3300);
    return()=>{dead=true;clearTimeout(t);anims.forEach(a=>{try{a.stop()}catch(e){}});[ic,bar,sub,fl,c1,c2,out,...L].forEach(v=>{try{v.stopAnimation()}catch(e){}})}},[]);
  const done=useRef(false);
  function end(){if(done.current)return;done.current=true;Animated.timing(out,{toValue:0,duration:450,useNativeDriver:false}).start(()=>onDone())}
  const isz=Math.min(m*.34*1.8,210);
  return <Animated.View style={{position:'absolute',left:0,right:0,top:0,bottom:0,width:W,height:H,backgroundColor:'#4fb0d9',zIndex:70,opacity:out}}>
    <Pressable onPress={end} style={{flex:1,alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
      <Svg width={W} height={H} style={{position:'absolute'}}><Defs><RadialGradient id="bg" cx="50%" cy="35%" r="75%"><Stop offset="0" stopColor="#b8f08a"/><Stop offset=".7" stopColor="#4fb0d9"/><Stop offset="1" stopColor="#2a6fa8"/></RadialGradient></Defs><Rect width={W} height={H} fill="url(#bg)"/></Svg>
      <Animated.Text allowFontScaling={false} style={{position:'absolute',top:H*.12,fontSize:m*.16,transform:[{translateX:c1.interpolate({inputRange:[0,1],outputRange:[-W*.3,W*1.15]})}]}}>☁️</Animated.Text>
      <Animated.Text allowFontScaling={false} style={{position:'absolute',top:H*.68,fontSize:m*.16,transform:[{translateX:c2.interpolate({inputRange:[0,1],outputRange:[-W*.3,W*1.15]})}]}}>☁️</Animated.Text>
      <Animated.View style={{opacity:ic,transform:[{scale:ic},{rotate:ic.interpolate({inputRange:[0,1],outputRange:['-200deg','0deg']})},{translateY:fl.interpolate({inputRange:[0,1],outputRange:[0,-m*.024]})}],shadowColor:'#000',shadowOpacity:.3,shadowRadius:14,elevation:10}}><Icon size={Math.min(m*.34,210)}/></Animated.View>
      <View style={{flexDirection:'row',marginTop:22}}>{name.map((c,i)=><Animated.Text allowFontScaling={false} key={i} style={{fontSize:Math.min(W*.1,44),fontWeight:'900',color:'#fff',textShadowColor:'#2a6fa8',textShadowOffset:{width:0,height:4},textShadowRadius:1,opacity:L[i],transform:[{translateY:L[i].interpolate({inputRange:[0,1],outputRange:[m*.07,0]})},{scale:L[i].interpolate({inputRange:[0,1],outputRange:[.4,1]})}]}}>{c}</Animated.Text>)}</View>
      <Animated.Text allowFontScaling={false} style={{color:'#fff',fontWeight:'800',marginTop:8,opacity:sub,textShadowColor:'#0006',textShadowRadius:6}}>{tr('3D-ферма')}</Animated.Text>
      <View style={{width:Math.min(W*.46,240),height:8,borderRadius:9,backgroundColor:'#ffffff44',marginTop:28,overflow:'hidden'}}><Animated.View style={{height:'100%',backgroundColor:'#ffd23f',width:bar.interpolate({inputRange:[0,1],outputRange:['0%','100%']})}}/></View>
    </Pressable></Animated.View>}
