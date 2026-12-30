import { type FormEvent, useEffect, useState } from 'react';
import { HelpCircle, MessageCircleReply, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';
import { questionService } from '../services/questionService';
import type { QuestionItem } from '../types';

interface EventQuestionsSectionProps {
  eventId: number;
  isOwner: boolean;
}

export function EventQuestionsSection({ eventId, isOwner }: EventQuestionsSectionProps) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newQuestion, setNewQuestion] = useState('');
  const [asking, setAsking] = useState(false);

  const [answeringId, setAnsweringId] = useState<number | null>(null);
  const [answerDraft, setAnswerDraft] = useState('');
  const [savingAnswer, setSavingAnswer] = useState(false);

  useEffect(() => {
    let active = true;
    questionService
      .listForEvent(eventId)
      .then((res) => {
        if (active) setQuestions(res);
      })
      .catch(() => {
        if (active) setQuestions([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault();
    if (newQuestion.trim().length < 5) {
      showToast('Please enter at least 5 characters for your question.', 'error');
      return;
    }
    setAsking(true);
    try {
      const created = await questionService.ask(eventId, newQuestion.trim());
      setQuestions((prev) => [created, ...prev]);
      setNewQuestion('');
      showToast('Question posted! The organizer has been notified.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to post question.'), 'error');
    } finally {
      setAsking(false);
    }
  };

  const handleAnswer = async (e: FormEvent, questionId: number) => {
    e.preventDefault();
    if (answerDraft.trim().length < 2) return;
    setSavingAnswer(true);
    try {
      const updated = await questionService.answer(eventId, questionId, answerDraft.trim());
      setQuestions((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
      setAnsweringId(null);
      setAnswerDraft('');
      showToast('Answer published and attendee notified.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save answer.'), 'error');
    } finally {
      setSavingAnswer(false);
    }
  };

  const handleDelete = async (questionId: number) => {
    try {
      await questionService.remove(eventId, questionId);
      setQuestions((prev) => prev.filter((q) => q.id !== questionId));
      showToast('Question removed.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to remove question.'), 'error');
    }
  };

  return (
    <section className="card p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Questions &amp; Answers
          </h2>
        </div>
        {questions.length > 0 && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {questions.length}
          </span>
        )}
      </div>

      {isAuthenticated && !isOwner && (
        <form onSubmit={handleAsk} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            required
            minLength={5}
            maxLength={1000}
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder="Have a question about parking, schedule, or accessibility?"
            aria-label="Ask a question about this event"
            className="input-field flex-1"
          />
          <button type="submit" disabled={asking} className="btn-primary shrink-0 py-2 text-xs">
            <Send className="h-3.5 w-3.5" />
            {asking ? 'Posting...' : 'Ask Question'}
          </button>
        </form>
      )}

      <div className="mt-5 space-y-4">
        {loading ? (
          <p className="text-sm text-slate-400">Loading Q&amp;A...</p>
        ) : questions.length > 0 ? (
          questions.map((item) => {
            const canDelete = isOwner || user?.id === item.user_id;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-100 p-4 dark:border-slate-800/80"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.question}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Asked by {item.author_name} ·{' '}
                      {new Date(item.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {isOwner && answeringId !== item.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setAnsweringId(item.id);
                          setAnswerDraft(item.answer ?? '');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                      >
                        <MessageCircleReply className="h-3.5 w-3.5" />
                        {item.answer ? 'Edit Reply' : 'Answer'}
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label="Delete question"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {item.answer && answeringId !== item.id && (
                  <div className="mt-3 rounded-lg border-l-2 border-indigo-500 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
                    <span className="text-xs font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                      Organizer Reply
                    </span>
                    <p className="mt-1 whitespace-pre-line">{item.answer}</p>
                  </div>
                )}

                {isOwner && answeringId === item.id && (
                  <form
                    onSubmit={(e) => handleAnswer(e, item.id)}
                    className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-950/60"
                  >
                    <textarea
                      rows={2}
                      required
                      minLength={2}
                      value={answerDraft}
                      onChange={(e) => setAnswerDraft(e.target.value)}
                      placeholder="Write your official reply..."
                      className="input-field resize-y text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setAnsweringId(null)}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingAnswer}
                        className="btn-primary py-1.5 text-xs"
                      >
                        {savingAnswer ? 'Saving...' : 'Publish Answer'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No questions asked yet.
            {isAuthenticated && !isOwner ? ' Ask the organizer anything above!' : ''}
          </p>
        )}
      </div>
    </section>
  );
}
