export type GameId = 'blackjack' | 'running-fast' | 'doudizhu';

export type GameStatus = 'available' | 'planned';

export interface GameDescriptor {
  id: GameId;
  name: string;
  subtitle: string;
  description: string;
  players: string;
  status: GameStatus;
}
