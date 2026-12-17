# Red-Eye

> Your tests stay up all night so you don't have to.

An overnight team of [Omega](https://github.com/future-agi/omega) agents that hunts down flaky tests with statistical proof, delegates root-cause fixes to **Tirion** (`tirion --prompt`), rejects fake fixes (retries, sleeps, skips, or weakened assertions), and opens a pull request **only** after the fix passes 100 consecutive reruns and clears the **SonarQube Cloud** quality gate.

Built for the **WeMakeDevs Night Shift** hackathon (Dec 17–23, 2026).

## How It Works

1. **Scout**: Reads GitHub Actions history to find suspect tests that both passed and failed on the same commit.
2. **Runner**: Reruns suspect tests in checkpointed rounds (`N = 50`), resuming cleanly at the next unfinished round after any crash (`SIGKILL`).
3. **Statistician**: Flags tests with repeatable failure rates (`>= 2/50`) and classifies likely causes (timing, test order, shared state, clock/randomness, network).
4. **Fixer**: Invokes `tirion --prompt` in an isolated git worktree (`red-eye/fix-<test-id>`) with failure logs and strict guardrails.
5. **Verifier**: Enforces the diff guard (no retries, sleeps, skips, or looser checks), reruns the fixed test `100` times, checks the SonarQube Cloud quality gate, and opens a PR with before/after failure rates—or quarantines the test.
6. **Reporter**: Sends the morning report (Slack/Discord + JSON + one-page fever-chart dashboard) including budget used, crash recoveries, and a "what I refused to do" log.

## Setup

```bash
cp .env.example .env
npm install
```

Fill in `.env` (`GITHUB_TOKEN`, `SONAR_TOKEN`, `SONAR_PROJECT_KEY`, `SONAR_ORGANIZATION`, webhook URL, and LLM key), then run:

```bash
npm start
```

## Run Logs

Overnight unattended 6+ hour run logs are stored in [`runs/`](./runs).
