import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  Request,
  ValidationPipe,
  Param,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { CreateUserDto } from '../dto/CreateUser.dto';
import { UserService } from '../service/user.service';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { UpdateUserDto } from '../dto/UpdateUse.dto';
import { UserResponseDto } from '../../auth/dto/UserResponse.dto';
import { plainToInstance } from 'class-transformer';

@ApiTags('Пользователи')
@Controller('user')
@UseInterceptors(ClassSerializerInterceptor)
export class UserController {
  constructor(private userService: UserService) {}

  @Post()
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: CreateUserDto })
  @ApiOkResponse({ type: UserResponseDto })
  async createUser(
    @Body() createUserDto: CreateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.userService.createUser(createUserDto);
    return plainToInstance(UserResponseDto, user, { excludeExtraneousValues: true });
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiBody({ type: UpdateUserDto })
  @ApiOkResponse({ type: UserResponseDto })
  async updateProfile(
    @Request() req: any,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.userService.updateProfile(
      req.user.id,
      updateUserDto,
    );
    return plainToInstance(UserResponseDto, user, { excludeExtraneousValues: true });
  }

  @Get()
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  async findAll(@Query('page') page = 1, @Query('limit') limit = 20) {
    const result = await this.userService.findAll(Number(page), Number(limit));
    return {
      ...result,
      data: result.data.map((user) => plainToInstance(UserResponseDto, user, { excludeExtraneousValues: true })),
    };
  }

  @Get('search')
  @ApiQuery({
    name: 'q',
    required: true,
    description: 'Поисковый запрос по нику',
    example: 'test',
  })
  @ApiOkResponse({ type: [UserResponseDto] })
  async search(@Query('q') query: string): Promise<UserResponseDto[]> {
    const users = await this.userService.searchByUsername(query);
    return users.map((user) => plainToInstance(UserResponseDto, user, { excludeExtraneousValues: true }));
  }

  @Get(':id')
  @ApiOkResponse({ type: UserResponseDto })
  async findById(@Param('id') id: string): Promise<UserResponseDto> {
    const user = await this.userService.findById(id);
    return plainToInstance(UserResponseDto, user, { excludeExtraneousValues: true });
  }
}
