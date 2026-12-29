import {project,clamp} from './camera.js?v=2026122721';
const ns='http://www.w3.org/2000/svg';
function element(parent,tag,options){
    const node=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(options))node.setAttribute(key,value);
    parent.append(node);
    return node;
}
const overlap=(a,b)=>a.left<b.right+5&&a.right>b.left-5&&a.top<b.bottom+5&&a.bottom>b.top-5;
const around=([x,y],r)=>({left:x-r,right:x+r,top:y-r,bottom:y+r});
const short={OrionNebula:'M42',CrabNebula:'M1',CosmicCliffs:'NGC 3324',CassiopeiaA:'Cas A',
    PillarsOfCreation:'M16',RingNebula:'M57',HorseheadNebula:'B33',ButterflyNebula:'NGC 6302',
    Westerlund2:'Wd 2',OmegaCentauri:'ω Cen'};

export function markers(host,landmarks,choose,openMenu,caption){
    const sky=element(host,'svg',{'aria-hidden':'true'});
    const drop=element(sky,'path',{class:'disk-drop'});
    const foot=element(sky,'circle',{class:'disk-foot',r:3});
    const keys=['center','sun','PillarsOfCreation'];
    const marks=new Map();
    for(const place of landmarks.values()){
        if(!keys.includes(place.id)&&!place.spot)continue;
        const group=element(sky,'g',{'data-pin':place.id});
        const leader=element(group,'path',{});
        element(group,'circle',{r:6.7});
        element(group,'circle',{r:2.3,class:'disk-dot'});
        const button=document.createElement('button');
        button.dataset.pin=place.id;
        button.onclick=()=>choose(place.id);
        host.append(button);
        marks.set(place.id,{place,group,leader,button});
    }
    let blocked=[],hits=[];
    function measure(){
        const compact=innerWidth<700||innerHeight<470;
        blocked=[...document.querySelectorAll('header,#disk .disk-block')]
            .map(el=>el.getBoundingClientRect()).filter(box=>box.width);
        for(const item of marks.values()){
            const {button,place}=item;
            const name=caption(place);
            button.setAttribute('aria-label',name);
            button.textContent=compact&&short[place.id]?short[place.id]:name;
            button.style.visibility='hidden';
            item.width=button.offsetWidth;
            item.height=button.offsetHeight;
        }
    }
    function draw(view,focus,on,w,h){
        hits=[];
        host.hidden=!on;
        if(!on)return;
        const pixel=point=>{
            const uv=project(point,view);
            return uv&&[(1+uv[0])*w/2,(1-uv[1])*h/2];
        };
        const show=new Set([focus.id,...keys]);
        const spots=[];
        for(const item of marks.values()){
            item.group.style.visibility='hidden';
            item.button.style.visibility='hidden';
        }
        const obstacles=blocked.slice();
        for(const id of show){
            const node=marks.get(id);
            if(!node)continue;
            const at=pixel(node.place.at);
            if(!at||at[0]<10||at[1]<10||at[0]>w-10||at[1]>h-10)continue;
            const box=around(at,8);
            if(blocked.some(other=>overlap(other,box)))continue;
            spots.push({id,node,at});
            obstacles.push(box);
            hits.push({id,x:at[0],y:at[1]});
        }
        drop.style.visibility=foot.style.visibility='hidden';
        if(focus.spot){
            const top=pixel(focus.at);
            const ground=pixel([focus.at[0],focus.at[1],0]);
            if(top&&ground&&Math.hypot(top[0]-ground[0],top[1]-ground[1])>7){
                drop.setAttribute('d','M'+top+'L'+ground);
                foot.setAttribute('cx',ground[0]);foot.setAttribute('cy',ground[1]);
                drop.style.visibility=foot.style.visibility='visible';
                obstacles.push(around(ground,5));
            }
        }
        for(const {id,node,at:[x,y]} of spots){
            const {place,group,leader,button,width,height}=node;
            group.setAttribute('transform','translate('+x+' '+y+')');
            group.style.visibility='visible';
            button.setAttribute('aria-pressed',String(id===focus.id));
            const dir=id==='center'?-1:1;
            const side=id==='sun'?1:-1;
            const opts=[[side,dir],[side,-dir],[-side,dir],[-side,-dir],[side,0],[-side,0],[0,dir],[0,-dir]];
            let chosen;
            for(const [u,v] of opts){
                const gap=innerWidth<550?14:24;
                const left=x+gap*u+(u-1)*.5*width;
                const top=y+gap*v+(v-1)*.5*height;
                const area={left,top,right:left+width,bottom:top+height};
                if(left<7||top<7||area.right>w-7||area.bottom>h-7||obstacles.some(b=>overlap(area,b)))continue;
                chosen=area;break;
            }
            if(!chosen){leader.setAttribute('d','');continue}
            obstacles.push(chosen);
            const {left,top,right,bottom}=chosen;
            const dx=clamp(x,left+4,right-4)-x,dy=clamp(y,top+4,bottom-4)-y;
            const k=7/Math.max(7,Math.hypot(dx,dy));
            leader.setAttribute('d','M'+[dx*k,dy*k]+'L'+[dx,dy]);
            button.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
            button.style.visibility='visible';
        }
    }
    function pick(x,y,touch){
        const ids=hits.filter(p=>Math.hypot(p.x-x,p.y-y)<(touch?24:13));
        if(ids.length>1)openMenu();
        else if(ids.length)choose(ids[0].id);
    }
    return {draw,measure,pick};
}
