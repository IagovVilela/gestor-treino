import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class FoodsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.FoodCreateInput) {
    return this.prisma.food.create({
      data,
    });
  }

  async findAll(filters?: {
    search?: string;
    skip?: number;
    take?: number;
  }) {
    const where: Prisma.FoodWhereInput = {};

    if (filters?.search) {
      const searchTerm = filters.search.toLowerCase().trim();
      
      // Busca case-insensitive e que aceita palavras parciais
      // MySQL não suporta mode: 'insensitive', então usamos contains que já é case-insensitive no MySQL
      // ou podemos usar uma busca mais flexível
      where.name = {
        contains: searchTerm,
      };
    }

    const [foods, total] = await Promise.all([
      this.prisma.food.findMany({
        where,
        skip: filters?.skip,
        take: filters?.take,
        orderBy: { name: 'asc' },
      }),
      this.prisma.food.count({ where }),
    ]);

    return {
      foods,
      total,
      page: filters?.skip ? Math.floor(filters.skip / (filters.take || 10)) + 1 : 1,
      totalPages: filters?.take ? Math.ceil(total / filters.take) : 1,
    };
  }

  async findById(id: string) {
    return this.prisma.food.findUnique({
      where: { id },
    });
  }

  async update(id: string, data: Prisma.FoodUpdateInput) {
    return this.prisma.food.update({
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    return this.prisma.food.delete({
      where: { id },
    });
  }
}





