const CricketCoach = (() => {
  let sessionStats = {
    totalBalls: 0,
    sweetSpotHits: 0,
    boundaries: 0,
    shotsPlayed: {}
  };

  function resetSession() {
    sessionStats = {
      totalBalls: 0,
      sweetSpotHits: 0,
      boundaries: 0,
      shotsPlayed: {}
    };
  }

  function recordShot(shotName, timingError, runsScored) {
    sessionStats.totalBalls++;
    if (timingError <= 0.85) sessionStats.sweetSpotHits++;
    if (runsScored >= 4) sessionStats.boundaries++;
    sessionStats.shotsPlayed[shotName] = (sessionStats.shotsPlayed[shotName] || 0) + 1;
  }

  function getDrillPrompt(drillId) {
    if (drillId === 'timing') {
      return 'Drill: Swing right as the ball reaches the popping crease—focus on clean contact.';
    }
    if (drillId === 'placement') {
      return 'Drill: Aim left (←) for leg-side flicks or right (→) for cover drives.';
    }
    if (drillId === 'loft') {
      return 'Drill: Lift upward (↑) with strong swing power to clear the ropes for 6.';
    }
    return 'Free Nets: Experiment with drives, sweeps, and lofted shots.';
  }

  function evaluate({ timingError, signedTiming, dir, isLofted, power, runsScored, bowled, drillId }) {
    if (bowled) {
      return {
        title: 'Clean Bowled — Stumps Hit',
        tip: 'Coach: Track the ball off the pitch and keep your bat straight down middle stump.'
      };
    }

    if (Math.abs(timingError) > 1.85) {
      const early = signedTiming < 0;
      return {
        title: early ? 'Swung Too Early' : 'Played Too Late',
        tip: early
          ? 'Coach: Hold your backswing briefly and let the ball travel deeper into the crease.'
          : 'Coach: Start your swing slightly earlier so you meet the ball out in front.'
      };
    }

    if (isLofted && power < 55) {
      return {
        title: 'Half-Lofted — Low Power',
        tip: 'Coach: Commit with a faster, fuller swing arc if you want to clear the infield.'
      };
    }

    if (drillId === 'placement' && Math.abs(dir) < 0.25) {
      return {
        title: 'Straight Back to Bowler',
        tip: 'Coach: Angle your swing left or right to open up scoring gaps on off or leg.'
      };
    }

    if (runsScored >= 4) {
      return {
        title: `${runsScored} Runs — Crisp Connection!`,
        tip: 'Coach: Great timing and balance—keep your head still and repeat that rhythm.'
      };
    }

    return {
      title: 'Controlled Shot — Good Contact',
      tip: 'Coach: Watch the ball closely and adjust swing angle to find open fielders.'
    };
  }

  function getSessionSummary() {
    const timingPct = sessionStats.totalBalls
      ? Math.round((sessionStats.sweetSpotHits / sessionStats.totalBalls) * 100)
      : 0;

    let topShot = 'None yet';
    let topCount = 0;
    for (const [shot, count] of Object.entries(sessionStats.shotsPlayed)) {
      if (count > topCount) {
        topCount = count;
        topShot = shot;
      }
    }

    let focusAdvice = 'Keep practicing consistent timing near the popping crease.';
    if (timingPct < 45) {
      focusAdvice = 'Focus on swinging right as the ball reaches the crease instead of rushing early.';
    } else if (sessionStats.boundaries === 0) {
      focusAdvice = 'Try lifting your swing slightly or hitting with more power to find boundaries.';
    }

    return {
      totalBalls: sessionStats.totalBalls,
      timingPct,
      boundaries: sessionStats.boundaries,
      topShot,
      focusAdvice
    };
  }

  return {
    resetSession,
    recordShot,
    getDrillPrompt,
    evaluate,
    getSessionSummary
  };
})();