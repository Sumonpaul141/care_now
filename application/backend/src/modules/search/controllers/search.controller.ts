import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Public } from '../../../common/decorators/public.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import { SearchCareUnitsQueryDto } from '../dtos/request/search-care-units.query.dto';
import type { CareUnitSearchDetailDto } from '../dtos/response/search.response.dto';
import { type SearchPage, SearchService } from '../services/search.service';

@Controller('care-units')
export class SearchController {
  constructor(private readonly search: SearchService) {}

  @Public()
  @Get()
  @ResponseMessage('Care units retrieved.')
  searchCareUnits(@Query() query: SearchCareUnitsQueryDto): Promise<SearchPage> {
    return this.search.searchCareUnits(query);
  }

  @Public()
  @Get(':id')
  @ResponseMessage('Care unit retrieved.')
  getCareUnit(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CareUnitSearchDetailDto> {
    return this.search.getCareUnit(id);
  }
}
