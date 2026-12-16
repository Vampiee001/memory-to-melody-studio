import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { FEEDBACK_ISSUES, validateFeedback } from '@/lib/song-feedback';

export function SongFeedback({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(0), [issues, setIssues] = useState<string[]>([]), [notes, setNotes] = useState('');
  const q = useQuery({ queryKey: ['song-feedback', projectId], queryFn: async () => {
    const r = await supabase.from('song_feedback').select('rating,issues,notes').eq('project_id', projectId).maybeSingle();
    if (r.error) throw r.error;
    return r.data;
  } });
  useEffect(() => { if (q.data) { setRating(q.data.rating); setIssues(q.data.issues); setNotes(q.data.notes); } }, [q.data]);
  const save = useMutation({ mutationFn: async () => {
    const error = validateFeedback({ rating, issues, notes });
    if (error) throw new Error(error);
    const auth = await supabase.auth.getUser();
    if (!auth.data.user) throw new Error('Please sign in again.');
    const r = await supabase.from('song_feedback').upsert({ project_id: projectId, user_id: auth.data.user.id, rating, issues, notes: notes.trim(), updated_at: new Date().toISOString() });
    if (r.error) throw r.error;
  }, onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['song-feedback', projectId] }); toast.success('Thanks — your feedback is saved'); }, onError: () => toast.error('Could not save feedback. Please retry.') });
  return <section className="space-y-3 rounded-2xl border border-border p-4" aria-labelledby="song-feedback-title">
    <h3 id="song-feedback-title" className="font-semibold">How does your song sound?</h3>
    <p className="text-xs text-muted-foreground">Listen first, then rate it. Feedback does not automatically regenerate your song.</p>
    {q.isPending ? <p>Loading feedback…</p> : q.error ? <div role="alert">Could not load feedback. <Button variant="ghost" onClick={() => q.refetch()}>Retry feedback</Button></div> : <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Song rating">{[1,2,3,4,5].map(n => <Button key={n} variant={rating === n ? 'gold' : 'outline'} aria-pressed={rating === n} aria-label={`Rate ${n} out of 5`} onClick={() => setRating(n)}>{n}</Button>)}</div>
      <p className="text-xs text-muted-foreground">1 = disappointing · 5 = love it</p>
      <fieldset className="space-y-2"><legend className="mb-2 text-sm">What could be better? (optional)</legend>{FEEDBACK_ISSUES.map(i => <label key={i.id} className="flex items-center gap-2 text-sm"><Checkbox checked={issues.includes(i.id)} onCheckedChange={v => setIssues(prev => v ? [...prev, i.id] : prev.filter(id => id !== i.id))} />{i.label}</label>)}</fieldset>
      <Label htmlFor="song-feedback-notes">Your feedback (optional)</Label><Textarea id="song-feedback-notes" maxLength={1000} value={notes} onChange={e => setNotes(e.target.value)} />
      <Button variant="outline" disabled={!rating || save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving feedback…' : 'Save feedback'}</Button>
    </>}
  </section>;
}
