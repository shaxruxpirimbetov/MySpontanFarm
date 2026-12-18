import React,{useEffect,useRef,useState,useReducer,useCallback} from 'react';
import {View,Text,Pressable,ScrollView,Modal,Dimensions,useWindowDimensions,PixelRatio,AppState,Share,Platform,StatusBar,Animated,Easing,PanResponder} from 'react-native';
import {GLView} from 'expo-gl';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import * as G from '../game/game';
import {C} from './theme';
import Html from './Html';
import Splash from './Splash';
import {initSound,beep as playBeep} from './sound';

const {ui,subscribe}=G;
const BoxCtx=React.createContext({width:360,height:700});
const useBox=()=>React.useContext(BoxCtx);
if(typeof window!=='undefined'&&window.__DEV_HOOK)window.__G=G;
function useUi(){const [,f]=useReducer(x=>x+1,0);useEffect(()=>subscribe(f),[]);return ui}
function useTick(ms){const [,f]=useReducer(x=>x+1,0);useEffect(()=>{const t=setInterval(f,ms);return()=>clearInterval(t)},[ms])}

const Chip=({children,style})=><View style={[{backgroundColor:C.bg,borderWidth:2,borderColor:C.bd,borderRadius:99,paddingVertical:7,paddingHorizontal:12,borderBottomWidth:5,borderBottomColor:C.sh},style]}>{children}</View>;
const T=({children,style})=><Text allowFontScaling={false} style={[{color:C.tx,fontWeight:'700',fontSize:14},style]}>{children}</Text>;
function RoundBtn({t,onPress,small}){return <Pressable onPress={onPress} style={({pressed})=>({width:42,height:42,borderRadius:21,borderWidth:2,borderColor:C.bd,backgroundColor:C.bg,alignItems:'center',justifyContent:'center',borderBottomWidth:pressed?2:5,borderBottomColor:C.sh})}><Text allowFontScaling={false} style={{fontSize:small?14:20,fontWeight:small?'800':'400',color:C.tx}}>{t}</Text></Pressable>}
function Btn({t,onPress,kind,style}){const bg=kind=='red'?C.red:kind=='o'?C.orange:C.green,sh=kind=='red'?C.redSh:kind=='o'?C.orangeSh:C.greenSh;
  return <Pressable onPress={onPress} style={({pressed})=>[{backgroundColor:bg,borderRadius:12,paddingVertical:10,paddingHorizontal:14,alignItems:'center',borderBottomWidth:pressed?1:3,borderBottomColor:sh},style]}><Text allowFontScaling={false} style={{color:'#fff',fontWeight:'800',fontSize:13}}>{t}</Text></Pressable>}

function Hud({ins}){
  const u=useUi(),h=u.hud;
  return <>
   <View pointerEvents="box-none" style={{position:'absolute',left:8,right:8,top:ins.top+8,flexDirection:'row',gap:6,justifyContent:'space-between'}}>
     <Chip style={{minWidth:104,overflow:'hidden',alignItems:'center'}}><T>{h.lvl}</T><View style={{position:'absolute',left:0,bottom:0,height:4,width:Math.max(0,Math.min(1,h.xp||0))*100+'%',backgroundColor:'#5bbf3a'}}/></Chip>
     <Chip><T>{h.coins}</T></Chip><Chip><T>{h.cap}</T></Chip></View>
   <Chip style={{position:'absolute',left:8,top:ins.top+56,paddingVertical:6,paddingHorizontal:10}}><T style={{fontSize:12}}>{h.clock}</T></Chip>
   {!!h.rep&&<View pointerEvents="none" style={{position:'absolute',alignSelf:'center',bottom:ins.bottom+98,backgroundColor:'#4a3521ee',paddingVertical:8,paddingHorizontal:14,borderRadius:99}}><Text allowFontScaling={false} style={{color:'#fff',fontSize:13,fontWeight:'700'}}>{h.rep}</Text></View>}
  </>}
function Side({ins}){
  const u=useUi();const {height:H}=useBox();
  return <View style={{position:'absolute',right:10,top:ins.top+58,maxHeight:H-ins.top-(u.walk?70:140),flexWrap:'wrap-reverse',gap:8,alignContent:'flex-start'}}>
    {!u.walk&&<><RoundBtn t="↺" onPress={()=>G.rotCam(-1)}/><RoundBtn t="↻" onPress={()=>G.rotCam(1)}/></>}
    <RoundBtn t={u.muted?'🔇':'🔊'} onPress={G.toggleMute}/>
    <RoundBtn small t={G.getLang()=='ru'?'RU':'QQ'} onPress={G.toggleLang}/>
    <RoundBtn t="💾" onPress={()=>G.open_('save')}/>
    <RoundBtn t="❓" onPress={()=>G.open_('info')}/>
    <RoundBtn t={u.walk?'🚪':'👁️'} onPress={G.toggleWalk}/>
    <RoundBtn t="🏦" onPress={()=>G.open_('bank')}/>
    <RoundBtn t="🧾" onPress={()=>G.open_('util')}/></View>}
const NAV=[['garden','🌾','Огород'],['barn','🏚️','Амбар'],['animals','🐄','Животные'],['build','🏗️','Стройки'],['orders','📋','Заказы']];
function Nav({ins}){
  useUi();const {height:BH}=useBox();const cp=BH<500;
  return <View style={{position:'absolute',left:8,right:8,bottom:ins.bottom+10,flexDirection:'row',gap:6,justifyContent:'center'}}>
    {NAV.map(([k,i,t])=><Pressable key={k} onPress={()=>G.nav(k)} style={({pressed})=>({flex:1,maxWidth:96,backgroundColor:C.bg,borderWidth:2,borderColor:C.bd,borderRadius:16,paddingVertical:cp?3:7,paddingHorizontal:2,alignItems:'center',borderBottomWidth:pressed?2:5,borderBottomColor:C.sh})}>
      <Text allowFontScaling={false} style={{fontSize:cp?17:23}}>{i}</Text><Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.6} style={{fontSize:cp?10:11,fontWeight:'700',color:C.tx,maxWidth:'100%'}}>{G.tr(t)}</Text></Pressable>)}</View>}
function Labels(){
  useTick(80);const L=G.getLabels();const {width:WW}=useBox();
  return <View pointerEvents="none" style={{position:'absolute',left:0,top:0,right:0,bottom:0,overflow:'hidden'}}>
    {Object.entries(L).map(([id,l])=>l.x>-60&&l.x<WW+60?<View key={id} style={{position:'absolute',left:l.x-80,top:l.y-(l.r?44:30),width:160,alignItems:'center'}}>
      <View style={{backgroundColor:l.r?'#fff3a6':'#fff',borderRadius:14,paddingHorizontal:7,paddingVertical:l.r?2:3,borderWidth:l.r?2:0,borderColor:'#f0b400',elevation:3,shadowOpacity:.2,shadowRadius:4}}><Text allowFontScaling={false} style={{fontSize:l.r?20:12,fontWeight:'700',color:'#222'}}>{l.t}</Text></View></View>:null)}</View>}
function Sheet({ins}){
  const u=useUi();const s=u.sheet;const {height:H}=useBox();
  const y=useRef(new Animated.Value(1)).current;const last=useRef(s);if(s)last.current=s;
  useEffect(()=>{Animated.timing(y,{toValue:s?0:1,duration:230,easing:Easing.out(Easing.cubic),useNativeDriver:true}).start()},[!!s]);
  const sh=s||last.current;if(!sh)return null;
  return <Animated.View pointerEvents={s?'auto':'none'} style={{position:'absolute',left:0,right:0,bottom:0,maxHeight:H*(H<500?.9:.72),maxWidth:560,width:'100%',alignSelf:'center',backgroundColor:C.bg,borderTopLeftRadius:24,borderTopRightRadius:24,borderTopWidth:3,borderColor:C.bd,transform:[{translateY:y.interpolate({inputRange:[0,1],outputRange:[0,H*.75]})}],zIndex:5}}>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingTop:12,paddingHorizontal:16,paddingBottom:6}}><Text allowFontScaling={false} style={{fontSize:19,fontWeight:'800',color:C.tx,flex:1}}>{sh.title}</Text>
      <Pressable onPress={G.close_} style={{width:36,height:36,borderRadius:18,backgroundColor:C.red,alignItems:'center',justifyContent:'center'}}><Text allowFontScaling={false} style={{color:'#fff',fontSize:18}}>✕</Text></Pressable></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:12,paddingBottom:ins.bottom+20}}><Html html={sh.html}/></ScrollView></Animated.View>}
function Sms({ins}){
  const u=useUi();if(!u.sms.length)return null;
  return <View style={{position:'absolute',left:8,right:58,top:ins.top+92,gap:6,zIndex:4}}>
    {u.sms.map(m=><View key={m.id} style={{backgroundColor:'#fff',borderWidth:2,borderColor:C.green,borderRadius:16,paddingVertical:8,paddingHorizontal:10,elevation:4}}>
      <Text allowFontScaling={false} style={{fontWeight:'700',fontSize:13,color:C.tx}}>{m.title}</Text><Text allowFontScaling={false} style={{fontSize:13,color:C.tx,marginVertical:3}}>{m.body}<Text allowFontScaling={false} style={{fontWeight:'800'}}>{m.amt}</Text></Text>
      <View style={{flexDirection:'row',gap:8}}><Btn style={{flex:1}} kind="o" t={G.tr('Отклонить')} onPress={()=>G.declineSMS(m.id)}/><Btn style={{flex:1}} t={G.tr('Подтвердить')} onPress={()=>G.confirmSMS(m.id)}/></View></View>)}
    {u.smsMore>0&&<Text allowFontScaling={false} style={{textAlign:'center',fontWeight:'800',fontSize:12,color:C.tx}}>+{u.smsMore}</Text>}</View>}
function Toast({ins}){
  const u=useUi();const o=useRef(new Animated.Value(0)).current;const [txt,setTxt]=useState('');
  useEffect(()=>{if(!u.toast)return;setTxt(u.toast);o.setValue(1);const t=setTimeout(()=>Animated.timing(o,{toValue:0,duration:300,useNativeDriver:true}).start(),2200);return()=>clearTimeout(t)},[u.toastId]);
  return <Animated.View pointerEvents="none" style={{position:'absolute',alignSelf:'center',top:ins.top+62,opacity:o,backgroundColor:'#4a3521ee',paddingVertical:9,paddingHorizontal:16,borderRadius:99,maxWidth:'88%',zIndex:9}}><Text allowFontScaling={false} style={{color:'#fff',fontSize:13,fontWeight:'600',textAlign:'center'}}>{txt}</Text></Animated.View>}
function ModalBox(){
  const u=useUi(),m=u.modal;if(!m)return null;
  return <View style={{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'#000a',alignItems:'center',justifyContent:'center',padding:24,zIndex:20}}>
    <View style={{backgroundColor:C.bg,borderWidth:3,borderColor:C.bd,borderRadius:24,paddingVertical:22,paddingHorizontal:18,width:'100%',maxWidth:340,alignItems:'center'}}>
      <Text allowFontScaling={false} style={{fontSize:64}}>{m.ic}</Text><Text allowFontScaling={false} style={{fontSize:23,fontWeight:'800',color:C.tx,marginVertical:6,textAlign:'center'}}>{m.t}</Text>
      <Text allowFontScaling={false} style={{fontSize:14,lineHeight:21,color:C.tx,textAlign:'center',marginTop:8,marginBottom:10}}>{m.p}</Text>
      <View style={{flexDirection:'row',gap:8,marginTop:8}}>{!!m.no&&<Btn style={{flex:1}} kind="o" t={m.no} onPress={G.modalNo}/>}<Btn style={{flex:1}} kind={m.no?'red':'g'} t={m.yes} onPress={G.modalYes}/></View></View></View>}
function Joystick({ins}){
  const u=useUi();const [k,setK]=useState({x:0,y:0});const tid=useRef(null);const ctr=useRef(null);const R=35,S=124;
  const apply=(x,y)=>{const l=Math.hypot(x,y)||1,c=Math.min(l,R),nx=x/l*c,ny=y/l*c;G.joy.x=nx/R;G.joy.y=-ny/R;setK({x:nx,y:ny})};
  const pos=(e,t)=>{
    if(typeof t.locationX==='number'&&!ctr.current)return [t.locationX-S/2,t.locationY-S/2];
    if(ctr.current)return [t.pageX-ctr.current[0],t.pageY-ctr.current[1]];
    return [0,0]};
  const reset=()=>{tid.current=null;G.joy.x=0;G.joy.y=0;setK({x:0,y:0})};
  const onStart=e=>{if(tid.current!=null)return;const t=e.nativeEvent.changedTouches[0];tid.current=t.identifier;
    ctr.current=null;const el=e.currentTarget;
    if(el&&el.getBoundingClientRect){const r=el.getBoundingClientRect();ctr.current=[r.left+S/2,r.top+S/2]}
    const [x,y]=pos(e,t);apply(x,y)};
  const onMove=e=>{if(tid.current==null)return;for(const t of e.nativeEvent.changedTouches)if(t.identifier===tid.current){const [x,y]=pos(e,t);apply(x,y)}};
  const onEnd=e=>{if(tid.current==null)return;for(const t of e.nativeEvent.changedTouches)if(t.identifier===tid.current)reset()};
  useEffect(()=>{if(!u.walk)reset()},[u.walk]);
  if(!u.walk)return null;
  return <View onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd} onTouchCancel={onEnd} style={{position:'absolute',left:28,bottom:ins.bottom+16,width:S,height:S,borderRadius:S/2,backgroundColor:'#fff8e7aa',borderWidth:3,borderColor:C.bd,zIndex:3}}>
    <View pointerEvents="none" style={{position:'absolute',left:35+k.x,top:35+k.y,width:54,height:54,borderRadius:27,backgroundColor:C.bd}}/></View>}
function Help(){
  const u=useUi(),h=u.help;if(!h)return null;
  return <View style={{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'#000b',alignItems:'center',justifyContent:'center',padding:16,zIndex:55}}>
    <View style={{backgroundColor:C.bg,borderWidth:3,borderColor:C.bd,borderRadius:24,width:'100%',maxWidth:400,padding:16,maxHeight:'92%'}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text allowFontScaling={false} style={{fontWeight:'800',fontSize:15,color:C.tx}}>{h.hd}</Text>
        <View style={{flexDirection:'row',gap:6}}><Pressable onPress={G.toggleLang} style={fb}><Text allowFontScaling={false} style={fbt}>{h.lang}</Text></Pressable><Pressable onPress={G.helpClose} style={fb}><Text allowFontScaling={false} style={fbt}>✕</Text></Pressable></View></View>
      <ScrollView><Text allowFontScaling={false} style={{fontSize:56,textAlign:'center',marginTop:8}}>{h.ic}</Text><Text allowFontScaling={false} style={{textAlign:'center',fontSize:21,fontWeight:'800',color:C.tx,marginTop:4,marginBottom:8}}>{h.title}</Text>
        <View style={{minHeight:170}}>{h.lines.map((l,i)=><Text allowFontScaling={false} key={i} style={{fontSize:15,lineHeight:21,color:C.tx,marginVertical:5}}>•  {l}</Text>)}</View></ScrollView>
      <View style={{flexDirection:'row',gap:6,justifyContent:'center',marginTop:10,marginBottom:4}}>{Array.from({length:h.n}).map((_,i)=><View key={i} style={{width:9,height:9,borderRadius:5,backgroundColor:i==h.i?C.green:'#e0cfa8',transform:[{scale:i==h.i?1.3:1}]}}/>)}</View>
      <View style={{flexDirection:'row',gap:8,marginTop:8}}>{h.back?<Btn style={{flex:1}} kind="o" t={h.backT} onPress={G.helpBack}/>:<View style={{flex:1}}/>}<Btn style={{flex:1}} t={h.next} onPress={G.helpNext}/></View></View></View>}
const fb={backgroundColor:C.bg,borderWidth:2,borderColor:C.bd,borderRadius:99,paddingVertical:6,paddingHorizontal:12};
const fbt={fontWeight:'800',fontSize:13,color:C.tx};
function Film({ins}){
  const u=useUi();useTick(66);const {width:W,height:H}=useBox();const f=u.film;if(!f)return null;
  const c=G.getCine();const vh=H*.7;
  const fade=Math.max(0,1-(c.t||0)/.7);
  const fr=c.frame;
  return <View style={{position:'absolute',left:0,right:0,top:0,bottom:0,zIndex:60}}>
    <Pressable onPress={()=>{if(!f.last)G.filmNext()}} style={{position:'absolute',left:0,right:0,top:0,height:vh}}>
      {fr&&<><View pointerEvents="none" style={{position:'absolute',left:fr.x-4,top:fr.y-4,width:fr.w+8,height:fr.h+8,borderWidth:6,borderColor:'#fff',borderRadius:6,backgroundColor:'transparent',elevation:8,shadowColor:'#000',shadowOpacity:.5,shadowRadius:10}}/>
        {fr.dim>0&&<>{[[0,0,W,fr.y-4],[0,fr.y+fr.h+4,W,vh],[0,fr.y-4,fr.x-4,fr.y+fr.h+4],[fr.x+fr.w+4,fr.y-4,W,fr.y+fr.h+4]].map(([a,b,cc,d],i)=><View key={i} pointerEvents="none" style={{position:'absolute',left:a,top:b,width:Math.max(0,cc-a),height:Math.max(0,d-b),backgroundColor:'rgba(0,0,0,'+Math.min(1,fr.dim)+')'}}/>)}</>}</>}
      {c.fx.map((q,i)=>q.f.kind=='stamp'?<View key={i} pointerEvents="none" style={{position:'absolute',left:W*.5-W*.34,width:W*.68,top:vh*.3,alignItems:'center',transform:[{rotate:'-12deg'}]}}><Text allowFontScaling={false} style={{color:'#d62828',borderWidth:5,borderColor:'#d62828',borderRadius:10,paddingHorizontal:14,paddingVertical:6,fontWeight:'900',fontSize:W*.08}}>{q.text}</Text></View>
        :q.x>-900?<View key={i} pointerEvents="none" style={{position:'absolute',left:q.x-120,width:240,top:q.y-54,alignItems:'center'}}><View style={{backgroundColor:'#fff',borderRadius:16,paddingVertical:8,paddingHorizontal:12,elevation:5}}><Text allowFontScaling={false} style={{color:'#222',fontWeight:'800',fontSize:15}}>{q.text}</Text></View></View>:null)}
      <View pointerEvents="none" style={{position:'absolute',left:0,top:0,right:0,bottom:0,backgroundColor:'#000',opacity:fade}}/></Pressable>
    <View pointerEvents="box-none" style={{position:'absolute',top:ins.top+10,left:10,right:10,flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
      <View style={{flexDirection:'row',gap:6}}>{Array.from({length:f.n}).map((_,i)=><View key={i} style={{width:9,height:9,borderRadius:5,backgroundColor:i==f.i?C.green:'#ffffff66',transform:[{scale:i==f.i?1.3:1}]}}/>)}</View>
      <View style={{flexDirection:'row',gap:8}}><Pressable onPress={G.toggleLang} style={fb}><Text allowFontScaling={false} style={fbt}>{f.lang}</Text></Pressable><Pressable onPress={G.filmEnd} style={fb}><Text allowFontScaling={false} style={fbt}>{f.skip}</Text></Pressable></View></View>
    <View style={{position:'absolute',left:0,right:0,bottom:0,height:H*.3,backgroundColor:'#1d1626',paddingTop:14,paddingHorizontal:16,paddingBottom:ins.bottom+14,justifyContent:'space-between',borderTopWidth:3,borderColor:C.bd}}>
      <Text allowFontScaling={false} style={{color:'#fff',fontSize:17,lineHeight:25,fontWeight:'600'}}>{f.text}</Text>
      <Btn style={{alignSelf:'flex-end',paddingHorizontal:22}} t={f.btn} onPress={f.last?G.filmEnd:G.filmNext}/></View></View>}

export default function GameScreen(){
  const ins=useSafeAreaInsets();const u=useUi();
  const [box,setBox]=useState(null);const boxRef=useRef({width:360,height:700});
  const PR=PixelRatio.get();const SC=Math.min(1,1.8/PR);const glRef=useRef(null);const glObj=useRef(null);const started=useRef(false);
  useEffect(()=>{initSound();try{require('expo-splash-screen').hideAsync()}catch(e){}
    G.host.beep=playBeep;
    G.host.copy=async t=>{try{const C2=require('expo-clipboard');await C2.setStringAsync(t);G.tr&&0;return true}catch(e){return false}};
    G.host.paste=async()=>{try{return await require('expo-clipboard').getStringAsync()}catch(e){return ''}};
    G.host.share=async t=>{try{await Share.share({message:t})}catch(e){}};
    const s=AppState.addEventListener('change',st=>{if(st!='active')G.save()});return()=>s.remove()},[]);
  const onCtx=useCallback(gl=>{
    const b=boxRef.current;glObj.current=gl;G.initGL(gl);G.resize(b.width,b.height,gl.drawingBufferWidth,gl.drawingBufferHeight);
    if(!started.current){started.current=true;G.initGame();G.start()}},[]);
  const onLayout=e=>{const {width,height}=e.nativeEvent.layout;if(Math.abs(width-boxRef.current.width)<1&&Math.abs(height-boxRef.current.height)<1&&box)return;
    boxRef.current={width,height};setBox({width,height})};
  useEffect(()=>{try{const SO=require('expo-screen-orientation');SO.lockAsync(u.walk?SO.OrientationLock.LANDSCAPE:SO.OrientationLock.PORTRAIT_UP).catch(()=>{})}catch(e){}},[u.walk]);
  const pinch=useRef(0);
  const T_=(fn)=>e=>{for(const t of e.nativeEvent.changedTouches)fn(t)};
  const ts=T_(t=>G.inDown(t.identifier,t.pageX,t.pageY)),tm=e=>{const ts_=e.nativeEvent.touches;for(const t of e.nativeEvent.changedTouches)G.inMove(t.identifier,t.pageX,t.pageY)},
    te=T_(t=>G.inUp(t.identifier,t.pageX,t.pageY,false)),tc=T_(t=>G.inUp(t.identifier,t.pageX,t.pageY,true));
  if(!box)return <View style={{flex:1,backgroundColor:'#9bdcf5'}} onLayout={onLayout}/>;
  const land=box.width>box.height;
  return <BoxCtx.Provider value={box}><View style={{flex:1,backgroundColor:'#9bdcf5'}} onLayout={onLayout}>
    <StatusBar hidden/>
    <View style={{position:'absolute',left:0,top:0,right:0,bottom:0}} onTouchStart={ts} onTouchMove={tm} onTouchEnd={te} onTouchCancel={tc}>
      <GLView key={land?'L':'P'} ref={glRef} style={{position:'absolute',left:0,top:0,width:Math.round(box.width*SC),height:Math.round(box.height*SC),transform:[{scale:1/SC}],transformOrigin:'top left'}} onContextCreate={onCtx} pointerEvents="none"/></View>
    {!u.film&&!u.splash&&<>
      <Labels/><Hud ins={ins}/><Sms ins={ins}/><Side ins={ins}/><Nav ins={ins}/><Joystick ins={ins}/><Sheet ins={ins}/><Toast ins={ins}/></>}
    <ModalBox/><Help/><Film ins={ins}/>
    {!!u.splash&&<Splash onDone={G.endSplash} W={box.width} H={box.height}/>}
  </View></BoxCtx.Provider>}
