import { Module } from '@nestjs/common';
import { AppConfigModule } from '../../shared/config/config.module';
import { SearchController } from './controllers/search.controller';
import { SearchRepository } from './repositories/search.repository';
import { SearchService } from './services/search.service';

@Module({
  imports: [AppConfigModule],
  controllers: [SearchController],
  providers: [SearchService, SearchRepository],
})
export class SearchModule {}
