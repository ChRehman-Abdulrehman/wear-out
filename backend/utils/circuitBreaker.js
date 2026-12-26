class CircuitBreaker {
  constructor(name, { failureThreshold = 5, cooldownMs = 30000 } = {}) {
    this.name = name;
    this.failureThreshold = failureThreshold;
    this.cooldownMs = cooldownMs;
    this.state = 'closed';
    this.failures = 0;
    this.nextAttemptAt = 0;
  }

  openError(message) {
    const err = new Error(message || `${this.name} is temporarily unavailable`);
    err.statusCode = 503;
    err.code = 'CIRCUIT_OPEN';
    return err;
  }

  async run(fn, fallback) {
    if (this.state === 'open') {
      if (Date.now() < this.nextAttemptAt) {
        if (fallback) return fallback();
        throw this.openError();
      }
      this.state = 'half-open';
    }

    try {
      const result = await fn();
      this.failures = 0;
      this.state = 'closed';
      return result;
    } catch (err) {
      this.failures += 1;
      if (this.state === 'half-open' || this.failures >= this.failureThreshold) {
        this.state = 'open';
        this.nextAttemptAt = Date.now() + this.cooldownMs;
      }
      throw err;
    }
  }

  getState() {
    return {
      name: this.name,
      state: this.state,
      failures: this.failures,
      nextAttemptAt: this.nextAttemptAt,
    };
  }

  reset() {
    this.state = 'closed';
    this.failures = 0;
    this.nextAttemptAt = 0;
  }
}

module.exports = { CircuitBreaker };
