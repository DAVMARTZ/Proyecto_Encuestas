-- =============================================================================
-- MIGRACIÓN IDEMPOTENTE: ÍNDICES DE RENDIMIENTO E INTEGRIDAD DE ORDEN
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_questions_survey_status
  ON questions(survey_id, status);

CREATE UNIQUE INDEX IF NOT EXISTS uq_survey_question_order
  ON questions(survey_id, display_order)
  WHERE status = 1;

CREATE INDEX IF NOT EXISTS idx_survey_responses_user_id
  ON survey_responses(user_id);

CREATE INDEX IF NOT EXISTS idx_survey_responses_submitted_at
  ON survey_responses(submitted_at);

CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_status
  ON survey_responses(survey_id, status);

CREATE INDEX IF NOT EXISTS idx_response_details_question_id
  ON response_details(question_id);

CREATE INDEX IF NOT EXISTS idx_response_details_option_id
  ON response_details(option_id);
