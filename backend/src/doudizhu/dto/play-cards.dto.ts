import { ArrayMaxSize, IsArray, IsString } from 'class-validator';

export class PlayCardsDto {
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  cardIds!: string[];
}
