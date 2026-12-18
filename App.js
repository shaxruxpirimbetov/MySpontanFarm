import React,{useEffect,useState,useReducer} from 'react';
import {View,Text,Pressable,ScrollView} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {loadStore,reportErr,ui,subscribe} from './src/game/game';
import GameScreen from './src/ui/GameScreen';
try{require('expo-splash-screen').preventAutoHideAsync()}catch(e){}
try{
  const EU=global.ErrorUtils;
  if(EU&&EU.setGlobalHandler)EU.setGlobalHandler((e,fatal)=>{reportErr(e)});
}catch(e){}
function ErrBox(){
  const [,f]=useReducer(x=>x+1,0);useEffect(()=>subscribe(f),[]);
  if(!ui.err)return null;
  return <View style={{position:'absolute',left:8,right:8,top:40,maxHeight:'60%',backgroundColor:'#fff',borderWidth:3,borderColor:'#e9584d',borderRadius:12,padding:10,zIndex:999}}>
    <Text style={{fontWeight:'800',color:'#e9584d'}}>Ошибка (сделай скриншот и отправь):</Text>
    <ScrollView><Text selectable style={{fontSize:11,color:'#222'}}>{ui.err}</Text></ScrollView>
    <Pressable onPress={()=>{ui.err='';f()}} style={{alignSelf:'flex-end',padding:8}}><Text style={{fontWeight:'800'}}>Закрыть</Text></Pressable></View>}
export default function App(){
  const [ok,setOk]=useState(false);
  useEffect(()=>{loadStore().finally(()=>setOk(true))},[]);
  return <SafeAreaProvider>{ok?<GameScreen/>:<View style={{flex:1,backgroundColor:'#9bdcf5'}}/>}<ErrBox/></SafeAreaProvider>}
