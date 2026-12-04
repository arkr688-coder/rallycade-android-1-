const CricketWorld = (() => {
  const canvas = document.getElementById('three-canvas');
  const sideCanvas = document.getElementById('side-cam-canvas');
  const sideCtx = sideCanvas.getContext('2d');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x283e4a);
  scene.fog = new THREE.FogExp2(0x3b4d4a, 0.0085);

  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.position.set(0, 2.5, 13.8);
  camera.lookAt(0, 1.1, -6);

  const ambientLight = new THREE.AmbientLight(0xffe9c9, 0.75);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xffb86c, 1.4);
  sunLight.position.set(-18, 22, -30);
  scene.add(sunLight);

  const grass = new THREE.Mesh(
    new THREE.CircleGeometry(95, 64),
    new THREE.MeshStandardMaterial({ color: 0x2b6e38, roughness: 0.85 })
  );
  grass.rotation.x = -Math.PI / 2;
  scene.add(grass);

  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 22),
    new THREE.MeshStandardMaterial({ color: 0xc8a97e, roughness: 0.9 })
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.01;
  scene.add(pitch);

  const creaseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const strikerCrease = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.08), creaseMat);
  strikerCrease.rotation.x = -Math.PI / 2;
  strikerCrease.position.set(0, 0.02, 8.8);
  scene.add(strikerCrease);

  const bowlerCrease = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.08), creaseMat);
  bowlerCrease.rotation.x = -Math.PI / 2;
  bowlerCrease.position.set(0, 0.02, -8.8);
  scene.add(bowlerCrease);

  const boundaryRope = new THREE.Mesh(
    new THREE.RingGeometry(68, 68.6, 64),
    new THREE.MeshBasicMaterial({ color: 0xf4f1ea, side: THREE.DoubleSide })
  );
  boundaryRope.rotation.x = -Math.PI / 2;
  boundaryRope.position.y = 0.03;
  scene.add(boundaryRope);

  const stadiumBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(76, 71, 14, 48, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x1d2b28, side: THREE.BackSide })
  );
  stadiumBowl.position.y = 7;
  scene.add(stadiumBowl);

  function createStumps(zPos) {
    const group = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xd9a760 });
    [-0.14, 0, 0.14].forEach(x => {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.75, 10), woodMat);
      stump.position.set(x, 0.375, 0);
      group.add(stump);
    });
    const bail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.03), woodMat);
    bail.position.set(0, 0.76, 0);
    group.add(bail);
    group.position.set(0, 0, zPos);
    scene.add(group);
    return group;
  }
  createStumps(10.0);
  createStumps(-10.0);

  // Batsman Rig
  const batsmanGroup = new THREE.Group();
  const kitMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f2 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0x142b4d });
  const batMat = new THREE.MeshStandardMaterial({ color: 0xc98a4b });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.26), kitMat);
  torso.position.y = 1.15;
  batsmanGroup.add(torso);

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.8, 0.24), kitMat);
  legs.position.y = 0.4;
  batsmanGroup.add(legs);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), helmetMat);
  head.position.y = 1.66;
  batsmanGroup.add(head);

  const batPivot = new THREE.Group();
  batPivot.position.set(0.24, 1.1, -0.1);
  const batBlade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 0.04), batMat);
  batBlade.position.y = -0.35;
  batPivot.add(batBlade);
  batsmanGroup.add(batPivot);

  batsmanGroup.position.set(-0.35, 0, 9.1);
  batsmanGroup.rotation.y = -0.35;
  scene.add(batsmanGroup);

  // Bowler Rig
  const bowlerGroup = new THREE.Group();
  const bowlerBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.24), kitMat);
  bowlerBody.position.y = 1.0;
  const bowlerHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x8d5524 })
  );
  bowlerHead.position.y = 1.58;
  bowlerGroup.add(bowlerBody, bowlerHead);
  bowlerGroup.position.set(0.4, 0, -11.5);
  scene.add(bowlerGroup);

  // Ball Mesh
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xb81d24, roughness: 0.35 })
  );
  scene.add(ballMesh);

  let ballPhase = 'idle';
  let ballPos = new THREE.Vector3(0.4, 1.8, -10);
  let ballVel = new THREE.Vector3(0, 0, 0);
  let swingCooldown = false;
  let shotTriggeredThisBall = false;
  let ballTrail = [];

  function prepareDelivery() {
    shotTriggeredThisBall = false;
    ballPhase = 'runup';
    ballTrail = [];
    bowlerGroup.position.set(0.35, 0, -12.5);
    ballPos.set(0.35, 1.85, -12.5);
    ballMesh.position.copy(ballPos);
    batPivot.rotation.set(0.2, 0, 0.25);
  }

  function releaseBall(difficulty) {
    ballPhase = 'bowling';
    const speed = DIFFICULTY_SPEED[difficulty] || 0.25;
    const lineOffset = (Math.random() - 0.5) * 0.45;

    ballPos.set(0.35, 1.9, -9.2);
    ballVel.set(
      (lineOffset - 0.35) / ((9.1 - (-9.2)) / speed),
      -0.055,
      speed
    );
  }

  function mirrorPose(dir, elevation) {
    batsmanGroup.position.x = THREE.MathUtils.clamp(-0.35 + dir * 0.25, -0.75, 0.15);
    if (!swingCooldown) {
      batPivot.rotation.z = 0.25 + dir * 0.65;
      batPivot.rotation.x = 0.2 - (0.5 - elevation) * 0.7;
    }
  }

  function swingBat(dir, elevation, power, onJudgeShot, onEarlySwing) {
    if (swingCooldown || ballPhase === 'hit' || ballPhase === 'dead') return;
    swingCooldown = true;

    batPivot.rotation.x = -1.15;
    batPivot.rotation.z = dir * 1.1;
    setTimeout(() => {
      batPivot.rotation.set(0.2, 0, 0.25);
      swingCooldown = false;
    }, 420);

    if (ballPhase === 'bowling' && ballPos.z >= 5.2 && ballPos.z <= 10.2 && !shotTriggeredThisBall) {
      shotTriggeredThisBall = true;
      ballPhase = 'hit';

      const sweetSpotZ = 8.3;
      const signedTiming = ballPos.z - sweetSpotZ;
      const timingError = Math.abs(signedTiming);
      const isLofted = elevation < 0.38 || power > 78;

      let shotName = 'Straight Drive';
      if (dir < -0.35) {
        shotName = isLofted ? 'Slog Sweep / Pull Sixer' : 'Flick / On Drive';
      } else if (dir > 0.35) {
        shotName = isLofted ? 'Lofted Cover Drive' : 'Classic Cover Drive';
      } else {
        shotName = isLofted ? 'Lofted Straight Drive' : 'Solid Front-Foot Drive';
      }

      let runsScored = 1;
      let qualityText = 'Good Timing';

      if (timingError <= 0.65) {
        if (isLofted && power >= 55) {
          runsScored = 6;
          qualityText = 'MAXIMUM! 6 RUNS';
        } else {
          runsScored = 4;
          qualityText = 'CRACKING BOUNDARY! 4 RUNS';
        }
      } else if (timingError <= 1.25) {
        runsScored = 2;
        qualityText = 'Placed into the gap · 2 Runs';
      } else if (timingError <= 1.85) {
        runsScored = 1;
        qualityText = 'Quick single · 1 Run';
      } else {
        runsScored = 0;
        qualityText = 'Leading edge · Dot ball';
      }

      ballVel.set(
        dir * 0.65 + (Math.random() - 0.5) * 0.15,
        runsScored === 6 ? 0.42 : 0.14,
        -0.85 - (runsScored * 0.12)
      );

      if (onJudgeShot) {
        onJudgeShot({ shotName, qualityText, runsScored, timingError, signedTiming, dir, isLofted, power });
      }
    } else if (ballPhase === 'bowling' && ballPos.z < 5.2 && onEarlySwing) {
      onEarlySwing();
    }
  }

  function renderSideTracker() {
    sideCtx.fillStyle = '#182b23';
    sideCtx.fillRect(0, 0, 240, 135);
    sideCtx.fillStyle = '#d98a3c';
    sideCtx.fillRect(0, 0, 240, 82);
    sideCtx.fillStyle = '#c8a97e';
    sideCtx.fillRect(20, 96, 200, 10);

    sideCtx.fillStyle = '#fff';
    sideCtx.fillRect(42, 76, 3, 20);
    sideCtx.fillRect(195, 76, 3, 20);

    if (ballTrail.length > 1) {
      sideCtx.strokeStyle = '#f5b942';
      sideCtx.lineWidth = 2.5;
      sideCtx.beginPath();
      ballTrail.forEach((pt, idx) => {
        const sx = 42 + ((pt.z + 10) / 20) * 153;
        const sy = 96 - pt.y * 24;
        if (idx === 0) sideCtx.moveTo(sx, sy);
        else sideCtx.lineTo(sx, sy);
      });
      sideCtx.stroke();
    }
  }

  function step({ difficulty, onBowled, onDotBall }) {
    if (ballPhase === 'runup') {
      bowlerGroup.position.z += 0.08;
      ballPos.z = bowlerGroup.position.z;
      ballMesh.position.copy(ballPos);
      if (bowlerGroup.position.z >= -9.2) {
        releaseBall(difficulty);
      }
    } else if (ballPhase === 'bowling') {
      ballPos.add(ballVel);
      ballVel.y -= 0.0038;

      if (ballPos.y <= 0.07) {
        ballPos.y = 0.07;
        ballVel.y = Math.abs(ballVel.y) * 0.72;
      }

      ballMesh.position.copy(ballPos);
      ballTrail.push({ y: ballPos.y, z: ballPos.z });

      if (ballPos.z > 10.3 && !shotTriggeredThisBall) {
        ballPhase = 'dead';
        const hitStumps = Math.abs(ballPos.x) < 0.22 && ballPos.y < 0.78;
        if (hitStumps && onBowled) {
          onBowled();
        } else if (onDotBall) {
          onDotBall();
        }
      }
    } else if (ballPhase === 'hit') {
      ballPos.add(ballVel);
      ballVel.y -= 0.008;
      if (ballPos.y <= 0.07) {
        ballPos.y = 0.07;
        ballVel.y = Math.abs(ballVel.y) * 0.55;
      }
      ballMesh.position.copy(ballPos);
      ballTrail.push({ y: ballPos.y, z: ballPos.z });
    }

    renderSideTracker();
    renderer.render(scene, camera);
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  return {
    prepareDelivery,
    mirrorPose,
    swingBat,
    step,
    resize
  };
})();