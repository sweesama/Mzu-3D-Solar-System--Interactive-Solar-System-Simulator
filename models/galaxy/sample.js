// Produce the analytic population away from the input thread. Both buffers
// are transferred back. Termination on cancellation also releases the CDF.
import {sampleDisk} from './stars.js?v=2026122723';
self.onmessage=({data:{field,count}})=>{
    const stars=sampleDisk(new Uint8Array(field),count);
    self.postMessage({field,stars},[field,stars]);
};
