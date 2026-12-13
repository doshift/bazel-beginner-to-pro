import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { orderedTopics } from '#lib/navigation';
import Course from './+page.svelte';
import Contents from './chapters/+page.svelte';
import Chapter from './learn/[topicId]/+page.svelte';

describe('prerendered course', () => {
  it('opens on the first chapter itself with a link to the next chapter', () => {
    const [first, second] = orderedTopics();
    const { body } = render(Course);
    expect(body).toContain(first.title);
    expect(body).toContain(`data-worked-lesson="${first.lessonId}"`);
    expect(body).toContain(`href="/learn/${second.id}"`);
    expect(body).not.toContain('Start chapter');
  });

  it('lists all chapters in reading order on the separate contents page', () => {
    const topics = orderedTopics();
    const { body } = render(Contents);
    const hrefs = [...body.matchAll(/href="\/learn\/([^"]+)"/g)].map((match) => match[1]);
    expect(hrefs).toEqual(topics.map((topic) => topic.id));
  });

  it('pairs a visible picture with syntax before any optional reading, in every chapter', () => {
    for (const topic of orderedTopics()) {
      const { body } = render(Chapter, { props: { data: { topic } } });
      const preview = body.slice(0, body.indexOf('<details'));
      expect(preview, topic.id).toContain('<svg');
      expect(preview, topic.id).toContain('<pre');
      expect(preview, topic.id).toContain(topic.picture.takeaway);
      expect(preview, topic.id).not.toContain('<dl');
      expect(body, topic.id).not.toMatch(/<details[^>]*\bopen\b/);
      expect(body, topic.id).toContain(`data-worked-lesson="${topic.lessonId}"`);
      expect(body, topic.id).not.toMatch(/<(?:button|input|form)\b|role="button"/);
      expect(body, topic.id).toContain(`href="/chapters#module-${topic.level}"`);
    }
  });
});
