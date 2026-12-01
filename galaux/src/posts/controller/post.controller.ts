import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
  Query,
  Delete,
  Patch,
} from '@nestjs/common';
import { CreatePostDto } from '../dto/CreatePost.dto';
import { PostService } from '../service/post.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { PostResponseDto } from '../dto/PostResponse.dto';
import { UpdatePostDto } from '../dto/UpdatePost.dto';
import { LikeResponseDto } from '../dto/LikeResponse.dto';

@ApiTags('Посты')
@Controller('post')
export class PostController {
  constructor(private readonly postsService: PostService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiBody({ type: CreatePostDto })
  @ApiOkResponse({ type: PostResponseDto })
  async create(@Request() req: any, @Body() createPostDto: CreatePostDto) {
    return this.postsService.createPost(
      req.user.id,
      req.user.role,
      createPostDto,
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiOkResponse({ type: [PostResponseDto] })
  async getFeed(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Request() req: any,
  ) {
    const currentUserId = req.user?.id;
    return this.postsService.getFeed(
      Number(page),
      Number(limit),
      currentUserId,
    );
  }

  @Post(':id/like')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: LikeResponseDto })
  async toggleLike(@Request() req: any, @Param('id') postId: string) {
    return this.postsService.toggleLike(req.user.id, postId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiBody({ type: UpdatePostDto })
  @ApiOkResponse({ type: PostResponseDto })
  async updatePost(
    @Request() req: any,
    @Param('id') postId: string,
    @Body() updatePostDto: UpdatePostDto,
  ) {
    return this.postsService.updatePost(req.user.id, postId, updatePostDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  async deletePost(@Request() req: any, @Param('id') postId: string) {
    return this.postsService.deletePost(req.user.id, postId);
  }
}
