// Only an intentional extra outward gesture at the perimeter exits a scene.
// Avoid interpreting the last few pixels of trackpad inertia as a new gesture.
export function outward(){
    let last=0,total=0;
    return (e,atEdge)=>{
        const now=performance.now();
        if(!atEdge||e.deltaY<=0||e.ctrlKey||e.metaKey||e.altKey||Math.abs(e.deltaX)>e.deltaY){
            total=0;return false;
        }
        if(now-last>310)total=0;
        last=now;
        total+=Math.min(105,e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?300:1));
        return total>=150;
    };
}
