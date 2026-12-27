// 单位应用服务：聚合指定单位的在招岗位、城市与多平台外部调研入口（docs/modules/platform-arch_interaction.md §3）。
import type { EmployerRepository } from '../../domain/repositories';
import type { EmployerProfile, EmployerResearchGroup, Job } from '../../domain/types';
import { defaultEmployerRepository } from '../../repositories/employer-repository';

export class EmployersService {
  private readonly employerRepo: EmployerRepository;

  constructor(employerRepo: EmployerRepository = defaultEmployerRepository) {
    this.employerRepo = employerRepo;
  }

  getEmployerProfile(name: string): EmployerProfile | null {
    return this.employerRepo.findByName(name);
  }

  getResearchGroups(job: Pick<Job, 'organization' | 'title' | 'org_type' | 'city'>): EmployerResearchGroup[] {
    return this.employerRepo.getResearchGroups(job);
  }
}

export const defaultEmployersService = new EmployersService();
