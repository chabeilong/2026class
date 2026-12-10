import { ArrayMaxSize, IsArray, IsString } from 'class-validator';

export class PlayCardsDto {
  @IsArray()
  @ArrayMaxSize(16)
  @IsString({ each: true })
  cardIds!: string[];
}
