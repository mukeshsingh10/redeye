// NightBudget tracks test and agent resource usage across the night
export class NightBudget {
  private testRuns = 0;
  private tirionCalls = 0;
  private hours = 0;
  constructor(public maxTestRuns: number, public maxTirionCalls: number, public maxHours: number) {}
  canRunTest() {
    return this.testRuns < this.maxTestRuns && this.hours < this.maxHours;
  }
  canCallTirion() {
    return this.tirionCalls < this.maxTirionCalls && this.hours < this.maxHours;
  }
  recordRun() {
    this.testRuns++;
  }
  recordTirionCall() {
    this.tirionCalls++;
  }
  addHours(h: number) {
    this.hours += h;
  }
  summary() {
    return {
      testRuns: this.testRuns,
      tirionCalls: this.tirionCalls,
      hours: this.hours,
      limitTestRuns: this.maxTestRuns,
      limitTirionCalls: this.maxTirionCalls,
      limitHours: this.maxHours
    };
  }
}
