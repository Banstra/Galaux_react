import {
  Controller,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
  Patch,
  Get,
  Delete,
  DefaultValuePipe,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { FriendshipService } from '../service/friendship.service';
import { UpdateFriendshipDto } from '../dto/UpdateFriendship.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { UserResponseDto } from '../../users/dto/UserResponse.dto';
import { FriendshipResponseDto } from '../dto/FriendshipResponse.dto';
import { plainToInstance } from 'class-transformer';
import { UserShortResponseDto } from '../../users/dto/UserShortResponse.dto';

@ApiTags('Друзья')
@Controller('friendship')
export class FriendshipController {
  constructor(private readonly friendshipsService: FriendshipService) {}

  @Post('request/:addresseeId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiParam({
    name: 'addresseeId',
    description: 'ID пользователя, которому отправляем запрос',
    example: '2',
  })
  @ApiOkResponse({ type: FriendshipResponseDto })
  async sendRequest(
    @Request() req: any,
    @Param('addresseeId') addresseeId: number,
  ): Promise<FriendshipResponseDto> {
    const friendship = await this.friendshipsService.sendRequest(
      req.user.id,
      addresseeId,
    );
    return plainToInstance(FriendshipResponseDto, friendship, {
      excludeExtraneousValues: true,
    });
  }

  @Patch(':requesterId/respond')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  async respond(
    @Request() req: any,
    @Param('requesterId') requesterId: number,
    @Body() dto: UpdateFriendshipDto,
  ) {
    return this.friendshipsService.updateStatus(
      requesterId,
      req.user.id,
      dto.status,
    );
  }

  @Delete(':friendId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  async deleteFriend(@Request() req: any, @Param('friendId') friendId: number) {
    return this.friendshipsService.deleteFriend(req.user.id, friendId);
  }

  @Get('my-friends')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiOkResponse({ type: [UserShortResponseDto] })
  async getFriends(
    @Request() req: any,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<UserShortResponseDto[]> {
    const friends = await this.friendshipsService.getFriends(
      req.user.id,
      page,
      limit,
    );
    return friends.map((friend) =>
      plainToInstance(UserShortResponseDto, friend, {
        excludeExtraneousValues: true,
      }),
    );
  }
}
