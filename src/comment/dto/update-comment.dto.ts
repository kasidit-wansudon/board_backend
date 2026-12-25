import { PickType } from '@nestjs/swagger';
import { CreateCommentDto } from './create-comment.dto';

// Only the text: a comment keeps its author and its post.
export class UpdateCommentDto extends PickType(CreateCommentDto, ['text']) {}
