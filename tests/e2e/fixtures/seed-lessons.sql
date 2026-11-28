-- QA seed fixture for lesson-service (TC-E-07).
-- Same data as docs/test-environment.md; idempotent: re-running resets lessons to 3.
-- Destructive by design: truncates lessons and cascades to progress rows.
-- Apply: scripts/apply-seed.sh   (the test suite only runs it inside a rolled-back transaction)
TRUNCATE lesson RESTART IDENTITY CASCADE;
INSERT INTO lesson (id, title, description, initial_code, expected_output) VALUES
(1, 'Hello, C#', 'Print the greeting exactly as shown.', 'Console.WriteLine("Hello, World!");', 'Hello, World!'),
(2, 'Simple Math', 'Print the result of 2 + 3.', 'Console.WriteLine(2 + 3);', '5'),
(3, 'Text Output', 'Print the platform name.', 'Console.WriteLine("C-Adventure");', 'C-Adventure');
SELECT setval('lesson_id_seq', (SELECT MAX(id) FROM lesson));
