export interface OrderedTopicRef {
  id: string;
  chapterPosition: number;
  topicPosition: number;
}

export function calculateProgress(
  totalTopics: number,
  completedTopicIds: Set<string>,
  courseTopicIds: string[]
): {
  completedCount: number;
  totalCount: number;
  percentage: number;
} {
  if (totalTopics <= 0 || courseTopicIds.length === 0) {
    return { completedCount: 0, totalCount: 0, percentage: 0 };
  }

  let completedCount = 0;
  for (const id of courseTopicIds) {
    if (completedTopicIds.has(id)) {
      completedCount += 1;
    }
  }

  const percentage = Math.round((completedCount / courseTopicIds.length) * 100);
  return {
    completedCount,
    totalCount: courseTopicIds.length,
    percentage,
  };
}

export function findNextIncompleteTopicId(
  orderedTopics: OrderedTopicRef[],
  completedTopicIds: Set<string>
): string | null {
  if (orderedTopics.length === 0) return null;

  const sorted = [...orderedTopics].sort((a, b) => {
    if (a.chapterPosition !== b.chapterPosition) {
      return a.chapterPosition - b.chapterPosition;
    }
    return a.topicPosition - b.topicPosition;
  });

  const firstIncomplete = sorted.find((t) => !completedTopicIds.has(t.id));
  return firstIncomplete ? firstIncomplete.id : sorted[0].id;
}

export function formatMinutes(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return "Self-paced";
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}
