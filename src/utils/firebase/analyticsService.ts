import { Crew, Assignment, assignmentService, crewService } from './services';

export interface CrewLeaderboard {
  rank: number;
  crewId: string;
  crewName: string;
  totalAssignments: number;
  generation: string;
  avatarColor: string;
}

export interface GenerationStats {
  generation: string;
  count: number;
  percentage: number;
  color: string;
}

export interface MonthlyAssignmentStats {
  month: string;
  monthNumber: number;
  year: number;
  count: number;
  assignments: Assignment[];
}

export const analyticsService = {
  // 1. LEADERBOARD CREW TERAKTIF
  getTopActiveCrews: async (limit: number = 10): Promise<CrewLeaderboard[]> => {
    try {
      const crews = await crewService.getAllCrews();
      
      // Filter hanya crew dengan assignment history
      const crewsWithAssignments = crews.filter(crew => 
        crew.assignmentHistory && crew.assignmentHistory.length > 0
      );
      
      // Sort by total assignments (descending)
      const sortedCrews = crewsWithAssignments.sort((a, b) => {
        const aCount = a.assignmentHistory?.length || 0;
        const bCount = b.assignmentHistory?.length || 0;
        return bCount - aCount;
      });
      
      // Take top N
      const topCrews = sortedCrews.slice(0, limit);
      
      // Generate colors for avatars
      const colors = [
        'bg-blue-500', 'bg-green-500', 'bg-yellow-500', 'bg-red-500', 
        'bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500',
        'bg-orange-500', 'bg-cyan-500'
      ];
      
      return topCrews.map((crew, index) => ({
        rank: index + 1,
        crewId: crew.id || '',
        crewName: crew.name,
        totalAssignments: crew.assignmentHistory?.length || 0,
        generation: crew.gen || 'Unknown',
        avatarColor: colors[index % colors.length]
      }));
    } catch (error) {
      console.error('Error getting top active crews:', error);
      return [];
    }
  },

  // 2. STATISTIK CREW PER GENERATION
  getCrewCountByGeneration: async (): Promise<GenerationStats[]> => {
    try {
      const crews = await crewService.getAllCrews();
      
      // Group by generation
      const generationMap = new Map<string, number>();
      
      crews.forEach(crew => {
        const gen = crew.gen || 'Unknown';
        generationMap.set(gen, (generationMap.get(gen) || 0) + 1);
      });
      
      const totalCrews = crews.length;
      const colors = [
        '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
        '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
      ];
      
      // Convert to array and sort by generation number
      const generations = Array.from(generationMap.entries())
        .map(([generation, count], index) => ({
          generation,
          count,
          percentage: totalCrews > 0 ? Math.round((count / totalCrews) * 100) : 0,
          color: colors[index % colors.length]
        }))
        .sort((a, b) => {
          // Sort by generation number if possible
          const aNum = parseInt(a.generation.replace(/\D/g, ''));
          const bNum = parseInt(b.generation.replace(/\D/g, ''));
          if (!isNaN(aNum) && !isNaN(bNum)) return aNum - bNum;
          return a.generation.localeCompare(b.generation);
        });
      
      return generations;
    } catch (error) {
      console.error('Error getting crew count by generation:', error);
      return [];
    }
  },

  // 3. STATISTIK ASSIGNMENT PER BULAN
  getAssignmentsByMonth: async (year?: number): Promise<MonthlyAssignmentStats[]> => {
    try {
      const assignments = await assignmentService.getAllAssignments();
      const currentYear = year || new Date().getFullYear();
      
      // Filter assignments for the specified year
      const yearAssignments = assignments.filter(assignment => {
        if (!assignment.createdAt) return false;
        
        let assignDate: Date;
        
        // Handle different date formats
        if (assignment.createdAt instanceof Date) {
          assignDate = assignment.createdAt;
        } 
        // Handle Firestore Timestamp
        else if (assignment.createdAt && typeof assignment.createdAt === 'object' && 'toDate' in assignment.createdAt) {
          assignDate = (assignment.createdAt as any).toDate();
        }
        // Handle string date
        else if (typeof assignment.createdAt === 'string') {
          assignDate = new Date(assignment.createdAt);
        }
        // Handle number timestamp
        else if (typeof assignment.createdAt === 'number') {
          assignDate = new Date(assignment.createdAt);
        } else {
          return false;
        }
        
        return assignDate.getFullYear() === currentYear;
      });
      
      // Group by month
      const monthMap = new Map<number, { count: number; assignments: Assignment[] }>();
      
      // Initialize all months
      for (let month = 0; month < 12; month++) {
        monthMap.set(month, { count: 0, assignments: [] });
      }
      
      // Populate with actual data
      yearAssignments.forEach(assignment => {
        if (!assignment.createdAt) return;
        
        let assignDate: Date;
        
        // Convert createdAt to Date dengan cara yang sama
        if (assignment.createdAt instanceof Date) {
          assignDate = assignment.createdAt;
        } 
        else if (assignment.createdAt && typeof assignment.createdAt === 'object' && 'toDate' in assignment.createdAt) {
          assignDate = (assignment.createdAt as any).toDate();
        }
        else if (typeof assignment.createdAt === 'string') {
          assignDate = new Date(assignment.createdAt);
        }
        else if (typeof assignment.createdAt === 'number') {
          assignDate = new Date(assignment.createdAt);
        } else {
          return;
        }
        
        const month = assignDate.getMonth();
        const monthData = monthMap.get(month);
        if (monthData) {
          monthData.count++;
          monthData.assignments.push(assignment);
        }
      });
      
      // Convert to array
      const monthNames = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
      ];
      
      return Array.from(monthMap.entries()).map(([monthNumber, data]) => ({
        month: monthNames[monthNumber],
        monthNumber: monthNumber + 1,
        year: currentYear,
        count: data.count,
        assignments: data.assignments
      }));
    } catch (error) {
      console.error('Error getting assignments by month:', error);
      return [];
    }
  },

  // GET TOTAL STATISTICS (untuk summary cards)
  getDashboardStats: async () => {
    try {
      const [crews, assignments, monthlyStats, generationStats, topCrews] = await Promise.all([
        crewService.getAllCrews(),
        assignmentService.getAllAssignments(),
        analyticsService.getAssignmentsByMonth(),
        analyticsService.getCrewCountByGeneration(),
        analyticsService.getTopActiveCrews(5)
      ]);

      return {
        totalCrews: crews.length,
        totalAssignments: assignments.length,
        monthlyStats,
        generationStats,
        topCrews
      };
    } catch (error) {
      console.error('Error getting dashboard stats:', error);
      throw error;
    }
  }
};