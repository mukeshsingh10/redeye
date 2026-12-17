You are fixing a FLAKY test. Do not hide the flakiness.

Test: {{testId}}
File: {{file}}
Failure rate: {{failures}}/{{runs}}
Suspected cause: {{cause}}

Failure logs (latest 3):
{{logs}}

FORBIDDEN:
- Retries (`retry(`, `retries:`, `jest.retryTimes`, `vi.retry`, `@flaky`, `pytest.mark.flaky`)
- Adding or raising waits (`sleep`, `setTimeout`, higher `timeout:` values)
- Skipping tests (`.skip`, `xit`, `xdescribe`, `test.todo`, `@pytest.mark.skip`)
- Weakening assertions or deleting test cases
- Modifying unrelated files outside the test and the source it imports

Requirements:
1. Fix the root cause cleanly.
2. Write a single-sentence explanation of the root cause to `ROOT_CAUSE.txt`.
3. Keep all SonarQube quality and security checks passing.
