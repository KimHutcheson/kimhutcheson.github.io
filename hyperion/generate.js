'use strict';
// Track an explicit Generate request across synchronous and worker based renderers.
(function () {
  const button = $('generate'), status = $('status');
  const originalGenerate = button.onclick;
  if (typeof originalGenerate !== 'function') {
    status.textContent = 'Generator failed to initialize. Reload HYPERION.';
    return;
  }
  let active = null, sequence = 0, dispatching = false;
  button.setAttribute('aria-label', 'Generate');
  button.title = 'Rebuild the selected visualization using its current settings and seed';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  function resetButton() {
    button.textContent = 'Generate';
    button.removeAttribute('aria-busy');
  }
  function finish(job, error) {
    if (active !== job) return;
    active = null;
    resetButton();
    if (error) {
      status.textContent = 'Generation failed: ' + (error.message || error);
    } else {
      const seconds = ((performance.now() - job.started) / 1000).toFixed(2);
      status.textContent = 'Generated #' + job.number + ' · ' + seconds + ' s';
    }
  }
  function interrupt() {
    if (!active) return false;
    active = null;
    resetButton();
    status.textContent = 'Generation interrupted';
    return true;
  }
  // Changes to the mode, settings, canvas size, etc. supersede an explicit request.
  const previousRender = render;
  render = function (...args) {
    if (!dispatching) interrupt();
    return previousRender.apply(this, args);
  };
  function watch(job, worker, done) {
    if (!worker) throw Error('Renderer did not start');
    const receive = worker.onmessage;
    worker.onmessage = function (event) {
      if (active !== job) {
        if (receive) receive.call(this, event);
        return;
      }
      try {
        if (receive) receive.call(this, event);
        if (event.data && event.data.error) {
          finish(job, event.data.error);
          return;
        }
        if (done(event.data)) {
          job.remaining--;
          if (!job.remaining) finish(job);
        }
      } catch (error) {
        worker.terminate();
        if (renderWorker === worker) renderWorker = null;
        if (deepWorker === worker) deepWorker = null;
        finish(job, error);
      }
    };
    const onError = worker.onerror;
    worker.onerror = function (event) {
      if (active === job) {
        if (typeof event.preventDefault === 'function') event.preventDefault();
        worker.terminate();
        if (renderWorker === worker) renderWorker = null;
        if (deepWorker === worker) deepWorker = null;
        finish(job, event.message || 'Rendering worker stopped');
      } else if (onError) onError.call(this, event);
    };
    worker.addEventListener('messageerror', () => {
      if (active === job) {
        worker.terminate();
        if (renderWorker === worker) renderWorker = null;
        if (deepWorker === worker) deepWorker = null;
        finish(job, 'Unable to read rendering results');
      }
    });
  }
  button.onclick = function () {
    interrupt();
    playing = false;
    const job = { number: ++sequence, started: performance.now(), mode, remaining: 0 };
    active = job;
    status.textContent = 'Generating #' + job.number + ' · ' + job.mode;
    button.textContent = 'Generating…';
    button.setAttribute('aria-busy', 'true');
    // Give the browser a paint before CPU intensive synchronous rendering starts.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (active !== job || mode !== job.mode) return;
      try {
        if (!W || !H) throw Error('Canvas has no drawable area');
        dispatching = true;
        originalGenerate.call(button);
        dispatching = false;
        if (deepModes.includes(mode)) {
          job.remaining = 1;
          watch(job, deepWorker, data => !!data.done);
        } else if (mode === 'Julia explorer') {
          job.remaining = dualWorkers.length;
          if (job.remaining !== 2) throw Error('Julia explorer did not start both renderers');
          dualWorkers.forEach(worker => watch(job, worker, () => true));
        } else if (escapeNames.includes(mode)) {
          job.remaining = 1;
          watch(job, renderWorker, () => true);
        } else {
          finish(job);
        }
      } catch (error) {
        dispatching = false;
        finish(job, error);
      }
    }));
  };
  const pause = $('pause').onclick;
  $('pause').onclick = function (...args) {
    const interrupted = interrupt();
    const wasPlaying = playing;
    if (interrupted && renderWorker) {
      renderWorker.terminate();
      renderWorker = null;
      rev++;
    }
    const result = pause.apply(this, args);
    if (interrupted) {
      cancelSpecial();
      status.textContent = 'Paused · Generate to restart';
    }
    if (wasPlaying || interrupted) status.textContent = 'Paused';
    playbackUI();
    return result;
  };
  const start = $('start').onclick;
  $('start').onclick = function (...args) {
    if (playing) return;
    interrupt();
    const result = start.apply(this, args);
    last = -Infinity;
    playbackUI();
    status.textContent = 'Running · ' + mode;
    return result;
  };
})();
