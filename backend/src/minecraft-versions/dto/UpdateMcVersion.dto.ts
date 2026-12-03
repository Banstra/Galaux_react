import { PartialType } from '@nestjs/swagger';
import { CreateMcVersionDto } from './CreateMcVersion.dto';

export class UpdateMcVersionDto extends PartialType(CreateMcVersionDto) {}
