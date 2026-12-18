'use strict';
// Web edition of the original Attila Desk avatar: same skeleton, UVs and painted materials.
function buildAttilaAvatar(THREE, parent) {
  const avatar = new THREE.Group();
  const bones = ATTILA_AVATAR.bones.map(([name, , position]) => {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.fromArray(position);
    return bone;
  });
  ATTILA_AVATAR.bones.forEach(([, parentIndex], i) => {
    (parentIndex < 0 ? avatar : bones[parentIndex]).add(bones[i]);
  });
  avatar.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const byName = Object.fromEntries(bones.map(bone => [bone.name, bone]));
  const texture = new THREE.TextureLoader().load(ATTILA_AVATAR.texture);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({map:texture, side:THREE.DoubleSide});
  function unpack(encoded, Type) {
    const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
    return new Type(bytes.buffer);
  }
  function coordinates(encoded) {
    return Float32Array.from(unpack(encoded, Int16Array), value => value / 10000);
  }
  const meshes = ATTILA_AVATAR.meshes.map(part => {
    const geo = new THREE.BufferGeometry();
    geo.setIndex(new THREE.BufferAttribute(unpack(part.indices, Uint16Array), 1));
    geo.setAttribute('position', new THREE.BufferAttribute(coordinates(part.position), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(unpack(part.uv, Uint16Array), 2, true));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(unpack(part.joints, Uint8Array), 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(unpack(part.weights, Uint8Array), 4, true));
    if (part.blink) {
      geo.morphTargetsRelative = true;
      geo.morphAttributes.position = [new THREE.BufferAttribute(coordinates(part.blink), 3)];
    }
    const mesh = new THREE.SkinnedMesh(geo, material);
    avatar.add(mesh);
    mesh.bind(skeleton, new THREE.Matrix4());
    mesh.frustumCulled = false;
    return mesh;
  });
  avatar.scale.setScalar(1.31);
  parent.add(avatar);
  const joints = ['left', 'right'].map((side, index) => {
    const k = index === 0 ? -1 : 1;
    const arm = byName[side+'UpperArm'], forearm = byName[side+'LowerArm'];
    arm.rotation.order = 'XYZ';
    arm.rotation.z = -k * 1.26;
    forearm.rotation.y = k * .36;
    const thigh=byName[side+'UpperLeg'], shin=byName[side+'LowerLeg'], foot=byName[side+'Foot'];
    thigh.position.x += k * .031;
    foot.rotation.y = -k * .10;
    const thighLength=shin.position.length(), shinLength=foot.position.length();
    const thighBias=Math.atan2(-shin.position.z,-shin.position.y);
    const shinBias=Math.atan2(-foot.position.z,-foot.position.y);
    return {k, arm, forearm, shoulder:byName[side+'Shoulder'],hand:byName[side+'Hand'], thigh, shin, foot, thighLength, shinLength, thighBias, shinBias};
  });
  function poseWalk(phase, motion, stepLength=.225, turn=0) {
    // The planted foot stays level while the pelvis lowers into each step.
    const pelvis = -.018 - motion * (.039 + .012 * Math.cos(2 * phase));
    parent.position.y = .008 + avatar.scale.y * pelvis;
    const support=Math.sin(phase);
    byName.hips.position.x=.018*support*motion;
    byName.hips.rotation.y=-.068*Math.cos(phase)*motion;
    byName.chest.rotation.y=.14*Math.cos(phase)*motion;
    byName.chest.rotation.z=.027*support*motion;
    byName.chest.rotation.x=-.05*motion;
    const acos = value => Math.acos(Math.max(-1,Math.min(1,value)));
    for (const joint of joints) {
      const {k, arm, forearm, shoulder, hand, thigh, shin, foot, thighLength:a, shinLength:b, thighBias, shinBias} = joint;
      const cycle=(phase/(2*Math.PI)+(k<0?.5:0))%1;
      const swing=THREE.MathUtils.clamp((cycle-.54)/.46,0,1);
      const blend=swing*swing*(3-2*swing);
      const stride=cycle<.54 ? 1-2*cycle/.54 : 2*blend-1;
      const lift=Math.sin(Math.PI*swing)**2;
      const forward=stepLength*stride*motion;
      const drop=-(shin.position.y+foot.position.y)+pelvis-.095*lift*motion;
      const distance=Math.min(Math.hypot(drop,forward),a+b-.0001);
      thigh.rotation.x=Math.atan2(forward,drop)+acos((a*a+distance*distance-b*b)/(2*a*distance))-thighBias;
      shin.rotation.x=-acos((distance*distance-a*a-b*b)/(2*a*b))+thighBias-shinBias;
      // A slight heel strike and toe-off link the level stance to the next swing.
      const stance=cycle/.54;
      const footPitch=cycle<.54 ? -.10*Math.max(0,1-stance/.20)+.23*Math.max(0,(stance-.75)/.25) :
        .23*(1-blend)-.10*blend;
      const roll=motion*footPitch;
      foot.rotation.x=roll-thigh.rotation.x-shin.rotation.x;
      // Shoulders oppose the leading thigh. The elbow flexes as the hand comes forward.
      const opposite=-k*Math.cos(phase-.12)*motion;
      shoulder.rotation.y=-.045*k*support*motion;
      arm.rotation.x=opposite*.35-.035*motion;
      arm.rotation.z=-k*(1.28-.034*motion);
      forearm.rotation.y=k*(.48+.21*opposite+.12*motion);
      forearm.rotation.z=k*.06;
      hand.rotation.y=-k*(.08+.07*opposite);
      thigh.rotation.z=k*.025*motion+turn*.035*motion;

    }
  }
  poseWalk(0,0);
  return {head:byName.head, joints, poseWalk, setBlink(value){meshes[1].morphTargetInfluences[0] = value;}};
}
