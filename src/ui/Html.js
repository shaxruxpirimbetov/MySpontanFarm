import React from 'react';
import {Text,View,Pressable,TextInput} from 'react-native';
import Slider from '@react-native-community/slider';
import {C} from './theme';
import {act,setLoan,setImp} from '../game/game';

const ENT={'&lt;':'<','&gt;':'>','&amp;':'&','&quot;':'"','&nbsp;':' '};
const dec=s=>s.replace(/&[a-z]+;/g,m=>ENT[m]||m);
function attrs(s){const a={};s.replace(/([\w-]+)(?:="([^"]*)")?/g,(m,k,v)=>{a[k]=v==null?'1':dec(v);return m});return a}
export function parse(h){
  const root={t:'root',a:{},c:[]},st=[root];const re=/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>|([^<]+)/g;let m;
  while((m=re.exec(h))){
    if(m[5]!=null){st[st.length-1].c.push(dec(m[5]));continue}
    const close=m[1],t=m[2].toLowerCase(),self=m[4]||t=='br'||t=='range'||t=='ta'||t=='input';
    if(close){if(st.length>1)st.pop();continue}
    const n={t,a:attrs(m[3].replace(/\/$/,'')),c:[]};
    // style="..." содержит ':' и ';' — парсим отдельно
    const sm=/style="([^"]*)"/.exec(m[3]);if(sm)n.a.style=sm[1];
    st[st.length-1].c.push(n);if(!self)st.push(n)}
  return root}
const INL={b:1,br:1,span:1,i:0};
const isInline=n=>typeof n=='string'||n.t=='b'||n.t=='br'||n.t=='span';
function Inline({nodes,inTx,style,k}){
  return <Text allowFontScaling={false} key={k} style={[{fontSize:12,color:C.tx,lineHeight:17},style]}>{nodes.map((n,i)=>{
    if(typeof n=='string')return n;
    if(n.t=='br')return '\n';
    if(n.t=='b')return <Text allowFontScaling={false} key={i} style={{fontWeight:'800',fontSize:inTx?14:12}}>{n.c.map(x=>typeof x=='string'?x:'').join('')}{inTx?'\n':''}</Text>;
    return <Text allowFontScaling={false} key={i}>{n.c.map(x=>typeof x=='string'?x:'').join('')}</Text>})}</Text>}
const txt=c=>c.map(x=>typeof x=='string'?x:x.t=='br'?'\n':txt(x.c||[])).join('');
function Btn({n}){
  const cls=n.a.class||'',off=n.a.disabled!=null;
  const bg=off?'#bbb':cls.includes('red')?C.red:cls.includes(' o')?C.orange:C.green;
  const sh=off?'#999':cls.includes('red')?C.redSh:cls.includes(' o')?C.orangeSh:C.greenSh;
  return <Pressable disabled={off} onPress={()=>act(n.a['data-a'])} style={({pressed})=>({backgroundColor:bg,borderRadius:12,paddingVertical:10,paddingHorizontal:11,minWidth:64,alignItems:'center',justifyContent:'center',borderBottomWidth:pressed?1:3,borderBottomColor:sh,marginTop:pressed?2:0})}>
    <Text allowFontScaling={false} style={{color:'#fff',fontWeight:'800',fontSize:13,textAlign:'center'}}>{txt(n.c)}</Text></Pressable>}
function pct(n){const m=/width:\s*([\d.]+)%/.exec((n.a.style||''));return m?Math.max(0,Math.min(100,+m[1])):0}
function Range({n}){
  const a=n.a;return <View style={{backgroundColor:'#fff',borderWidth:2,borderColor:C.row,borderRadius:16,padding:12,marginTop:8}}>
    <View style={{flexDirection:'row',justifyContent:'space-between'}}><Text allowFontScaling={false} style={{fontSize:13,fontWeight:'700',color:C.tx}}>{a.label}</Text><Text allowFontScaling={false} style={{fontSize:15,fontWeight:'700',color:C.tx}}>{a.text}</Text></View>
    <Slider style={{height:38}} minimumValue={+a.min} maximumValue={+a.max} step={+a.step} value={+a.val} minimumTrackTintColor={C.green} thumbTintColor={C.green} onValueChange={v=>setLoan(a.id,Math.round(v))}/></View>}
const Ta=React.memo(function Ta({n}){
  const a=n.a;const [v,setV]=React.useState(a.ro?a.val:'');
  React.useEffect(()=>{if(a.ro)setV(a.val)},[a.val]);
  return <TextInput allowFontScaling={false} multiline editable={!a.ro} value={a.ro?v:undefined} defaultValue={a.ro?undefined:''} placeholder={a.ph} placeholderTextColor="#aaa" onChangeText={t=>{if(!a.ro)setImp(t)}} style={{height:84,marginTop:8,borderWidth:2,borderColor:C.row,borderRadius:14,padding:8,fontSize:12,fontFamily:'monospace',backgroundColor:'#fff',color:C.tx,textAlignVertical:'top'}}/>});
export function Node({n,inTx}){
  if(typeof n=='string')return <Text allowFontScaling={false} style={{fontSize:12,color:C.tx}}>{n}</Text>;
  const cl=n.a.class||'';
  if(n.t=='button')return <Btn n={n}/>;
  if(n.t=='range')return <Range n={n}/>;
  if(n.t=='ta')return <Ta n={n}/>;
  if(n.t=='i')return null;
  if(n.t=='div'&&cl=='bar')return <View style={{height:12,borderRadius:9,backgroundColor:C.row,overflow:'hidden',marginTop:8}}>{n.c.filter(x=>x.t=='i').map((x,i)=><View key={i} style={{height:'100%',width:pct(x)+'%',backgroundColor:'#5bbf3a'}}/>)}</View>;
  const st=n.a.style||'';
  let box={};
  if(cl=='row')box={flexDirection:'row',alignItems:'center',gap:10,backgroundColor:'#fff',borderWidth:2,borderColor:C.row,borderRadius:16,padding:9,marginTop:8};
  else if(cl=='ic')box={width:42,alignItems:'center'};
  else if(cl=='tx')box={flex:1};
  else if(cl=='iob')box={flexDirection:'row',gap:8,marginTop:8};
  else if(cl=='ioh')box={marginTop:16};
  else if(cl=='note')box={padding:8};
  const al=/text-align:\s*right/.test(st)?'right':cl=='note'||cl=='ic'?'center':undefined;
  if(/margin-top:\s*(\d+)px/.test(st))box={...box,marginTop:+/margin-top:\s*(\d+)px/.exec(st)[1]};
  const kids=n.c,out=[];let buf=[];
  const tstyle={textAlign:al,...(cl=='ic'?{fontSize:30,lineHeight:36}:{}),...(cl=='ioh'?{fontWeight:'800',fontSize:14}:{}),...(cl=='note'?{fontSize:13}:{})};
  const flush=()=>{if(buf.length){out.push(<Inline key={out.length} nodes={buf} inTx={cl=='tx'} style={tstyle}/>);buf=[]}};
  kids.forEach(k=>{if(isInline(k))buf.push(k);else{flush();out.push(<Node key={out.length} n={k}/>)}});flush();
  const flexBtn=cl=='iob';
  return <View style={box}>{flexBtn?out.map((o,i)=><View key={i} style={{flex:1}}>{o}</View>):out}</View>}
export default function Html({html}){
  const tree=React.useMemo(()=>parse(html||''),[html]);
  return <View>{tree.c.map((k,i)=><Node key={i} n={k}/>)}</View>}
