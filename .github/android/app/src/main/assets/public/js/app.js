let selectedModeIndex = 1;
let selectedDifficulty = 'Easy';
let rallyCoins = 347;
let playerXP = 70;
let playerLevel = 4;

let gameRunning = false;
let gamePaused = false;
let runs = 0;
let wickets = 0;
let ballsBowled = 0;
let maxOvers = 4;
let targetRuns = null;
let overHistory = [];
let cameraStarted = false;

function selectMode(index) {
  selectedModeIndex = index;
  const mode = GAME_MODES[index];

  document.querySelectorAll('.mode-card').forEach((card, i) => {
    card.classList.toggle('active', i === index);
  });
  document.querySelectorAll('.dot').forEach((dot, i) => {
    dot.classList.toggle('active', i === index);
  });

  document.getElementById('mode-title').textContent = mode.title;
  document.getElementById('mode-description').textContent = mode.desc;
  document.getElementById('cta-label').textContent = mode.cta;

  document.getElementById('custom-overs-panel').classList.toggle('active', mode.id === 'custom');
  document.getElementById('nets-drill-panel').classList.toggle('active', mode.id === 'nets');
}

function shiftMode(dir) {
  const next = (selectedModeIndex + dir + GAME_MODES.length) % GAME_MODES.length;
  selectMode(next);
  const cards = document.querySelectorAll('.mode-card');
  cards[next].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}

function addCoins(amount) {
  rallyCoins += amount;
  document.getElementById('coins-value').textContent = rallyCoins;
}

function addXP(amount) {
  playerXP += amount;
  if (playerXP >= 100) {
    playerLevel++;
    playerXP -= 100;
  }
  document.getElementById('player-level-title').textContent = `Level ${playerLevel} · Club Player`;
  document.getElementById('xp-bar-fill').style.width = `${playerXP}%`;
  document.getElementById('xp-remaining-text').textContent = `${100 - playerXP} XP to Level ${playerLevel + 1}`;
}

function setBanner(main, sub, coachTip) {
  document.getElementById('banner-main').textContent = main;
  document.getElementById('banner-sub').textContent = sub;
  if (coachTip) {
    document.getElementById('banner-coach').textContent = coachTip;
  }
}

function updateScoreHUD() {
  document.getElementById('hud-runs').textContent = runs;
  document.getElementById('hud-wickets').textContent = wickets;
  document.getElementById('hud-balls').textContent = `${Math.floor(ballsBowled / 6)}.${ballsBowled % 6}`;

  const container = document.getElementById('over-balls-container');
  container.innerHTML = '';
  for (let i = 0; i < 6; i++) {
    const dot = document.createElement('div');
    dot.className = 'ball-dot';
    const val = overHistory[i];
    if (val !== undefined) {
      dot.textContent = val;
      if (val === 'W') dot.classList.add('wicket');
      else if (val === 4 || val === 6) dot.classList.add('boundary');
      else dot.classList.add('run');
    }
    container.appendChild(dot);
  }
}

function recordBallOutcome(runValue, isWicket) {
  const mode = GAME_MODES[selectedModeIndex];
  ballsBowled++;

  if (isWicket) {
    if (mode.id !== 'nets') wickets++;
    overHistory.push('W');
  } else {
    runs += runValue;
    overHistory.push(runValue);
    if (runValue >= 4) {
      addXP(runValue * 2);
      addCoins(runValue);
    }
  }

  if (overHistory.length > 6) {
    overHistory = [overHistory[overHistory.length - 1]];
  }

  updateScoreHUD();
}

function handleShotSwing(dir, elevation, power) {
  if (!gameRunning || gamePaused) return;
  const drillId = document.getElementById('nets-drill-select').value;

  CricketWorld.swingBat(
    dir,
    elevation,
    power,
    ({ shotName, qualityText, runsScored, timingError, signedTiming, isLofted }) => {
      SoundEngine.play('bat');
      if (runsScored >= 4) SoundEngine.play('boundary');

      CricketCoach.recordShot(shotName, timingError, runsScored);
      const feedback = CricketCoach.evaluate({
        timingError,
        signedTiming,
        dir,
        isLofted,
        power,
        runsScored,
        bowled: false,
        drillId
      });

      setBanner(`${shotName} — ${feedback.title}`, qualityText, feedback.tip);
      recordBallOutcome(runsScored, false);
      setTimeout(startNextDelivery, 2100);
    },
    () => {
      setBanner(
        'Swung Too Early',
        'Wait for the ball to reach the popping crease',
        'Coach: Hold your backswing briefly and let the ball travel closer.'
      );
    }
  );
}

function startNextDelivery() {
  if (!gameRunning || gamePaused) return;

  const mode = GAME_MODES[selectedModeIndex];
  if (mode.id !== 'nets') {
    if (wickets >= 10 || ballsBowled >= maxOvers * 6 || (targetRuns && runs >= targetRuns)) {
      finishMatch();
      return;
    }
  }

  CricketCoach.recordShot('Unplayed / Setup', 9.9, 0);
  CricketCoach.sessionStats;
  CricketWorld.prepareDelivery();
}

async function startMatch() {
  const mode = GAME_MODES[selectedModeIndex];
  maxOvers = mode.id === 'custom'
    ? Math.max(1, Math.min(50, parseInt(document.getElementById('custom-overs-input').value, 10) || 5))
    : mode.overs;
  targetRuns = mode.target;

  runs = 0;
  wickets = 0;
  ballsBowled = 0;
  overHistory = [];
  gameRunning = true;
  gamePaused = false;

  CricketCoach.resetSession();

  document.getElementById('lobby-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'block';
  document.getElementById('hud-max-overs').textContent = mode.id === 'nets' ? '∞' : maxOvers;
  document.getElementById('hud-diff-label').textContent = selectedDifficulty;

  updateScoreHUD();

  if (!cameraStarted) {
    cameraStarted = true;
    const ok = await MotionTracker.start(
      () => gameRunning && !gamePaused,
      (dir, elevation) => CricketWorld.mirrorPose(dir, elevation),
      (dir, elevation, power) => handleShotSwing(dir, elevation, power)
    );
    if (!ok) {
      setBanner(
        'Camera unavailable — Keyboard/Mouse Mode',
        'Use Arrow Keys or SPACE to play shots',
        'Coach: Swing with ← / ↑ / → or SPACE as the ball nears the crease.'
      );
    }
  }

  const drillTip = mode.id === 'nets'
    ? CricketCoach.getDrillPrompt(document.getElementById('nets-drill-select').value)
    : 'Coach: Watch the ball closely and time your swing near the crease.';

  setBanner(
    targetRuns ? `Target: ${targetRuns} runs` : `${mode.name} Started`,
    'Watch the bowler and mirror your shot on camera',
    drillTip
  );

  setTimeout(startNextDelivery, 1300);
  requestAnimationFrame(gameLoop);
}

function gameLoop() {
  if (!gameRunning) return;
  requestAnimationFrame(gameLoop);
  if (gamePaused) return;

  CricketWorld.step({
    difficulty: selectedDifficulty,
    onBowled: () => {
      SoundEngine.play('wicket');
      const feedback = CricketCoach.evaluate({ bowled: true });
      setBanner('CLEAN BOWLED!', feedback.title, feedback.tip);
      recordBallOutcome(0, true);
      setTimeout(startNextDelivery, 2000);
    },
    onDotBall: () => {
      setBanner(
        "Let's bowl that again",
        'Dot ball · Watch the line closely',
        'Coach: Swing as the ball reaches the popping crease to make contact.'
      );
      recordBallOutcome(0, false);
      setTimeout(startNextDelivery, 1900);
    }
  });
}

function pauseGame() {
  gamePaused = true;
  const summary = CricketCoach.getSessionSummary();
  document.getElementById('modal-title').textContent = 'Match Paused';
  document.getElementById('modal-body').innerHTML =
    `Score: <b>${runs}/${wickets}</b> (${Math.floor(ballsBowled / 6)}.${ballsBowled % 6} Overs)<br>` +
    `Sweet-Spot Timing: <b>${summary.timingPct}%</b> · Boundaries: <b>${summary.boundaries}</b><br>` +
    `Coach Note: ${summary.focusAdvice}`;
  document.getElementById('modal-overlay').style.display = 'grid';
}

function finishMatch() {
  gamePaused = true;
  const earnedCoins = Math.max(15, runs * 2);
  addCoins(earnedCoins);
  addXP(35);

  const summary = CricketCoach.getSessionSummary();
  let resultHeading = 'Innings Complete!';
  if (targetRuns) {
    resultHeading = runs >= targetRuns ? '🎉 Daily Chase Won!' : 'Target Missed!';
  }

  document.getElementById('modal-title').textContent = resultHeading;
  document.getElementById('modal-body').innerHTML =
    `Final Score: <b>${runs}/${wickets}</b><br>` +
    `Sweet-Spot Timing: <b>${summary.timingPct}%</b> · Top Shot: <b>${summary.topShot}</b><br>` +
    `Rewards Earned: <b>+${earnedCoins} RallyCoins</b> & <b>+35 XP</b><br>` +
    `Coach Advice: ${summary.focusAdvice}`;
  document.getElementById('modal-overlay').style.display = 'grid';
}

function exitToLobby() {
  gameRunning = false;
  gamePaused = false;
  document.getElementById('modal-overlay').style.display = 'none';
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('lobby-screen').style.display = 'flex';
}

/* Event Wiring */
document.getElementById('btn-prev-mode').addEventListener('click', () => shiftMode(-1));
document.getElementById('btn-next-mode').addEventListener('click', () => shiftMode(1));
document.querySelectorAll('.mode-card').forEach((card, idx) => {
  card.addEventListener('click', () => selectMode(idx));
});
document.querySelectorAll('.diff-pill').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.diff-pill').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    selectedDifficulty = btn.dataset.diff;
  });
});

document.getElementById('btn-start-match').addEventListener('click', startMatch);
document.getElementById('btn-recalibrate').addEventListener('click', () => {
  MotionTracker.recalibrate();
  setBanner('Camera Recalibrated', 'Stand ready with your hands/bat visible');
});
document.getElementById('btn-pause').addEventListener('click', pauseGame);
document.getElementById('btn-resume').addEventListener('click', () => {
  gamePaused = false;
  document.getElementById('modal-overlay').style.display = 'none';
});
document.getElementById('btn-exit').addEventListener('click', exitToLobby);

document.getElementById('btn-ad-coins').addEventListener('click', () => addCoins(20));
document.getElementById('btn-buy-coins').addEventListener('click', () => addCoins(100));
document.getElementById('btn-invite').addEventListener('click', () => {
  addXP(20);
  alert('Invite Bonus Claimed: +20 XP!');
});
document.getElementById('btn-career').addEventListener('click', () => {
  const summary = CricketCoach.getSessionSummary();
  alert(`CAREER PROFILE\nLevel: ${playerLevel} (Club Player)\nRallyCoins: ${rallyCoins}\nSweet-Spot Timing: ${summary.timingPct}%`);
});
document.getElementById('btn-tv').addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
  else document.exitFullscreen();
});
document.getElementById('btn-settings').addEventListener('click', () => {
  const isOn = SoundEngine.toggle();
  alert(`Sound Effects: ${isOn ? 'ON' : 'OFF'}`);
});
document.getElementById('btn-games').addEventListener('click', () => alert('Rallycade Motion Cricket Loaded'));
document.getElementById('btn-locker').addEventListener('click', () => alert('Locker: Classic Willow Bat & Test Whites Equipped'));
document.getElementById('btn-notif').addEventListener('click', () => alert('Daily Challenge: Score 25+ in 2 Overs!'));
document.getElementById('btn-help').addEventListener('click', () => alert('Tip: Stand ~1.5m from your camera in good light so your bat/arm motion tracks clearly.'));

window.addEventListener('keydown', e => {
  if (!gameRunning || gamePaused) return;
  if (e.code === 'ArrowLeft') handleShotSwing(-0.85, 0.5, 70);
  if (e.code === 'ArrowRight') handleShotSwing(0.85, 0.5, 70);
  if (e.code === 'ArrowUp') handleShotSwing(0.15, 0.15, 92);
  if (e.code === 'Space') handleShotSwing(0.0, 0.55, 65);
});

document.getElementById('three-canvas').addEventListener('click', () => {
  if (gameRunning && !gamePaused) {
    handleShotSwing((Math.random() - 0.5) * 1.2, 0.3, 80);
  }
});

window.addEventListener('resize', () => CricketWorld.resize());