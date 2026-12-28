/* Original project-local animation contract built on the existing Sprites renderer. No imported third-party art or runtime dependency. */
(function(root,factory){const x=factory();if(typeof module==='object'&&module.exports)module.exports=x;if(root)root.GunnarAnimation=x;})(typeof globalThis!=='undefined'?globalThis:null,function(){
const atlas={
  "idle": {
    "pose": [
      "front0",
      "front1",
      "front0",
      "front1",
      "front0",
      "front1"
    ],
    "offsetX": [
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "offsetY": [
      0,
      1,
      0,
      1,
      0,
      1
    ],
    "fps": 4,
    "loop": true
  },
  "walk": {
    "pose": [
      "front0",
      "step",
      "front1",
      "step",
      "front0",
      "step"
    ],
    "offsetX": [
      0,
      -1,
      0,
      1,
      0,
      -1
    ],
    "offsetY": [
      0,
      -1,
      0,
      -1,
      0,
      -1
    ],
    "fps": 8,
    "loop": true
  },
  "attack": {
    "pose": [
      "front0",
      "front0",
      "attack",
      "attack",
      "attack",
      "front0"
    ],
    "offsetX": [
      0,
      -1,
      1,
      3,
      1,
      0
    ],
    "offsetY": [
      0,
      -1,
      -3,
      -1,
      0,
      0
    ],
    "fps": 9,
    "loop": false
  },
  "block": {
    "pose": [
      "front0",
      "front0",
      "front0",
      "front0",
      "front0",
      "front0"
    ],
    "offsetX": [
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "offsetY": [
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "scaleX": [
      1,
      1,
      0.94,
      0.94,
      1,
      1
    ],
    "fps": 6,
    "loop": false
  },
  "hurt": {
    "pose": [
      "front0",
      "front0",
      "front1",
      "front0",
      "front0",
      "front0"
    ],
    "offsetX": [
      0,
      3,
      6,
      3,
      1,
      0
    ],
    "offsetY": [
      0,
      -1,
      0,
      1,
      0,
      0
    ],
    "alpha": [
      1,
      1,
      0.82,
      1,
      1,
      1
    ],
    "fps": 9,
    "loop": false
  },
  "death": {
    "pose": [
      "front0",
      "front0",
      "ko",
      "ko",
      "ko",
      "ko"
    ],
    "offsetX": [
      0,
      1,
      0,
      0,
      0,
      0
    ],
    "offsetY": [
      0,
      2,
      3,
      3,
      3,
      3
    ],
    "alpha": [
      1,
      1,
      1,
      1,
      0.9,
      0.8
    ],
    "fps": 6,
    "loop": false
  }
};
const states=Object.freeze(Object.keys(atlas));
function frame(state,index){if(!Object.prototype.hasOwnProperty.call(atlas,state))throw Error('Unknown Gunnar state');const c=atlas[state];if(!Number.isInteger(index)||index<0||index>=c.pose.length)throw RangeError('Invalid frame index');return {state,index,job:'knight',pose:c.pose[index],flipX:false,offsetX:c.offsetX[index],offsetY:c.offsetY[index],scaleX:c.scaleX?.[index]??1,alpha:c.alpha?.[index]??1,fps:c.fps,loop:c.loop};}
return Object.freeze({states,frame,framesPerState:6,artSource:'existing knight job sprite, provisional Gunnar reference'});
});