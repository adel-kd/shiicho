import type {IconName} from '../components/Icon';
export const activities:{id:string;type:number;name:string;description:string;icon:IconName;duration:number;stake:string}[]=[
{id:'run',type:2,name:'Running',description:'Run a set distance within a time limit.',icon:'run',duration:40,stake:'0.01'},
{id:'study',type:1,name:'Studying',description:'Focused study for a set duration.',icon:'study',duration:120,stake:'0.01'},
{id:'wake',type:3,name:'Wake up',description:'Wake up at a specific time and check in.',icon:'wake',duration:15,stake:'0.01'},
{id:'workout',type:4,name:'Home workout',description:'Move with purpose. Complete your target reps.',icon:'workout',duration:30,stake:'0.01'},
{id:'focus',type:1,name:'Don’t touch phone',description:'Keep your phone flat and your attention on what matters.',icon:'focus',duration:90,stake:'0.01'},
{id:'meetup',type:5,name:'Meetup',description:'Check in with GPS and a compass heading.',icon:'meetup',duration:30,stake:'0.01'}];
export const activityForType=(type:number)=>activities.find(a=>a.type===type)||activities[1];
export const shortWallet=(wallet:string)=>wallet.slice(0,5)+'…'+wallet.slice(-4);
export const explorer=(sig:string)=>`https://explorer.solana.com/tx/${sig}?cluster=devnet`;
export function clock(seconds:number){return `${Math.floor(seconds/3600).toString().padStart(2,'0')}:${Math.floor(seconds%3600/60).toString().padStart(2,'0')}:${Math.floor(seconds%60).toString().padStart(2,'0')}`}
