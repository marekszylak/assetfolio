import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { UpdatePortfolioDto } from './dto/update-portfolio.dto';
import { PortfoliosService } from './portfolios.service';

@ApiTags('Portfolios')
@ApiBearerAuth()
@Controller('portfolios')
export class PortfoliosController {
  constructor(private readonly portfoliosService: PortfoliosService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new portfolio' })
  create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreatePortfolioDto,
  ) {
    return this.portfoliosService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all portfolios for the current user' })
  findAll(@CurrentUser('userId') userId: string) {
    return this.portfoliosService.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a portfolio by ID with its assets' })
  findOne(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.portfoliosService.findOne(id, userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a portfolio' })
  update(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdatePortfolioDto,
  ) {
    return this.portfoliosService.update(id, userId, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a portfolio and all its assets' })
  remove(@Param('id') id: string, @CurrentUser('userId') userId: string) {
    return this.portfoliosService.remove(id, userId);
  }
}
