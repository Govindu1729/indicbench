/**
 * Elo rating computation (LMSys Chatbot Arena style).
 *
 * Standard Elo: each model starts at `base` rating; after a head-to-head
 * vote, ratings update by K * (score - expectedScore). Votes are applied in
 * chronological order so the final ratings reflect the full history.
 */

export interface EloVote {
  winnerId: string;
  loserId: string;
  createdAt: Date;
}

export interface EloResult {
  rating: number;
  wins: number;
  losses: number;
}

export function computeElo(
  votes: EloVote[],
  k = 32,
  base = 1200
): Map<string, EloResult> {
  const ratings = new Map<string, EloResult>();

  const get = (id: string): EloResult =>
    ratings.get(id) ?? { rating: base, wins: 0, losses: 0 };

  const sorted = [...votes].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
  );

  for (const vote of sorted) {
    const winner = get(vote.winnerId);
    const loser = get(vote.loserId);

    const expectedWinner =
      1 / (1 + Math.pow(10, (loser.rating - winner.rating) / 400));
    const expectedLoser = 1 - expectedWinner;

    ratings.set(vote.winnerId, {
      rating: Math.round(winner.rating + k * (1 - expectedWinner)),
      wins: winner.wins + 1,
      losses: winner.losses,
    });
    ratings.set(vote.loserId, {
      rating: Math.round(loser.rating + k * (0 - expectedLoser)),
      wins: loser.wins,
      losses: loser.losses + 1,
    });
  }

  return ratings;
}