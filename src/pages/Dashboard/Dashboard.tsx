import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../../utils/redux/store';
import { crewService, assignmentService, jobRoleService, authService, convertToDate, AssignmentHistory } from '../../utils/firebase/services';
import Card from '../../components/Card';
import './Dashboard.scss';

interface UpcomingBirthday {
  crewId: string;
  crewName: string;
  birthDate: Date;
  daysUntil: number;
  age: number;
  birthPlace?: string;
}

interface LeaderboardCrew {
  crewId: string;
  crewName: string;
  generation: string;
  totalAssignments: number;
  recentAssignments: AssignmentHistory[];
  profilePic?: string;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({
    totalCrews: 0,
    totalAssignments: 0,
    totalJobRoles: 0,
    totalUsers: 0,
  });
  
  const [upcomingBirthdays, setUpcomingBirthdays] = useState<UpcomingBirthday[]>([]);
  const [leaderboardCrews, setLeaderboardCrews] = useState<LeaderboardCrew[]>([]);
  const [loading, setLoading] = useState(true);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const { user } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      try {
        await Promise.all([
          fetchStats(),
          fetchUpcomingBirthdays(),
          fetchLeaderboardCrews(),
        ]);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
    
    const interval = setInterval(() => {
      fetchUpcomingBirthdays();
    }, 60000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const [crews, assignments, jobRoles, users] = await Promise.all([
        crewService.getAllCrews(),
        assignmentService.getAllAssignments(),
        jobRoleService.getAllJobRoles(),
        authService.getAllUsers(),
      ]);

      setStats({
        totalCrews: crews.length,
        totalAssignments: assignments.length,
        totalJobRoles: jobRoles.length,
        totalUsers: users.length,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchUpcomingBirthdays = async () => {
    try {
      const crews = await crewService.getAllCrews();
      const today = new Date();
      const upcomingBirthdaysList: UpcomingBirthday[] = [];
      
      for (const crew of crews) {
        if (!crew.birthDate) continue;
        
        let birthDate: Date | null = null;
        
        if (crew.birthDate instanceof Date) {
          birthDate = crew.birthDate;
        } else if (typeof crew.birthDate === 'string') {
          birthDate = new Date(crew.birthDate);
        } else {
          birthDate = convertToDate(crew.birthDate);
        }
        
        if (!birthDate || isNaN(birthDate.getTime())) continue;
        
        const currentYearBirthday = new Date(
          today.getFullYear(),
          birthDate.getMonth(),
          birthDate.getDate()
        );
        
        const nextBirthday = currentYearBirthday < today 
          ? new Date(today.getFullYear() + 1, birthDate.getMonth(), birthDate.getDate())
          : currentYearBirthday;
        
        const diffTime = nextBirthday.getTime() - today.getTime();
        const daysUntil = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        const age = today.getFullYear() - birthDate.getFullYear();
        const hasHadBirthdayThisYear = 
          today.getMonth() > birthDate.getMonth() || 
          (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
        
        const finalAge = hasHadBirthdayThisYear ? age : age - 1;
        
        upcomingBirthdaysList.push({
          crewId: crew.id || '',
          crewName: crew.name,
          birthDate: birthDate,
          daysUntil,
          age: finalAge,
          birthPlace: crew.birthPlace
        });
      }
      
      upcomingBirthdaysList.sort((a, b) => a.daysUntil - b.daysUntil);
      setUpcomingBirthdays(upcomingBirthdaysList.slice(0, 5));
    } catch (error) {
      console.error('Error fetching birthdays:', error);
    }
  };

  const fetchLeaderboardCrews = async () => {
    try {
      setLeaderboardLoading(true);
      const crews = await crewService.getAllCrews();
      
      const crewsWithAssignments = crews.filter(
        crew => crew.assignmentHistory && crew.assignmentHistory.length > 0
      );
      
      const leaderboardData: LeaderboardCrew[] = crewsWithAssignments.map(crew => {
        const sortedHistory = [...(crew.assignmentHistory || [])].sort((a, b) => {
          const dateA = convertToDate(a.createdAt)?.getTime() || 0;
          const dateB = convertToDate(b.createdAt)?.getTime() || 0;
          return dateB - dateA;
        });
        
        const recentAssignments = sortedHistory.slice(0, 3);
        
        return {
          crewId: crew.id || '',
          crewName: crew.name,
          generation: crew.gen || crew.generationNumber?.toString() || 'N/A',
          totalAssignments: crew.assignmentHistory?.length || 0,
          recentAssignments,
        };
      });
      
      leaderboardData.sort((a, b) => b.totalAssignments - a.totalAssignments);
      setLeaderboardCrews(leaderboardData.slice(0, 10));
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  const refreshLeaderboard = async () => {
    await fetchLeaderboardCrews();
  };

  const getCountdownMessage = (days: number): string => {
    if (days === 0) return '🎉 TODAY! 🎉';
    if (days === 1) return 'Tomorrow';
    if (days <= 7) return `${days} days left`;
    if (days <= 30) return `${Math.floor(days / 7)} weeks left`;
    return `${Math.floor(days / 30)} months left`;
  };

  const getBirthdayEmoji = (days: number): string => {
    if (days === 0) return '🎂';
    if (days <= 3) return '🎁';
    if (days <= 7) return '🎈';
    if (days <= 30) return '⭐';
    return '📅';
  };

  const getRankEmoji = (index: number): string => {
    switch(index) {
      case 0: return '🥇';
      case 1: return '🥈';
      case 2: return '🥉';
      default: return `#${index + 1}`;
    }
  };

  const getRankColor = (index: number): string => {
    switch(index) {
      case 0: return 'from-yellow-400 to-yellow-500';
      case 1: return 'from-gray-400 to-gray-500';
      case 2: return 'from-orange-400 to-orange-500';
      default: return 'from-blue-400 to-blue-500';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header mb-8">
        <h1 className="text-3xl font-bold text-primary-dark">Dashboard</h1>
        <p className="text-gray-600">Welcome back, {user?.crewName}!</p>
      </div>

      <div className="stats-grid">
        <Card className="stat-card">
          <div className="stat-icon bg-yellow-100 text-yellow-600">
            👥
          </div>
          <h3 className="stat-value">{stats.totalCrews}</h3>
          <p className="stat-label">Total Crew</p>
        </Card>

        <Card className="stat-card">
          <div className="stat-icon bg-blue-100 text-blue-600">
            📋
          </div>
          <h3 className="stat-value">{stats.totalAssignments}</h3>
          <p className="stat-label">Total Assignments</p>
        </Card>

        <Card className="stat-card">
          <div className="stat-icon bg-green-100 text-green-600">
            🛠️
          </div>
          <h3 className="stat-value">{stats.totalJobRoles}</h3>
          <p className="stat-label">Job Roles</p>
        </Card>

        <Card className="stat-card">
          <div className="stat-icon bg-purple-100 text-purple-600">
            👤
          </div>
          <h3 className="stat-value">{stats.totalUsers}</h3>
          <p className="stat-label">Active Users</p>
        </Card>
      </div>

      <div className="dashboard-grid mt-8">
        <div className="upcoming-birthdays">
          <h2 className="text-2xl font-bold text-primary-dark mb-4">🎂 Upcoming Birthdays</h2>
          <Card className="p-6">
            {upcomingBirthdays.length > 0 ? (
              <div className="space-y-4">
                {upcomingBirthdays.map((birthday, index) => (
                  <div 
                    key={birthday.crewId} 
                    className={`p-4 rounded-lg border ${
                      birthday.daysUntil === 0 
                        ? 'bg-gradient-to-r from-pink-50 to-yellow-50 border-pink-200' 
                        : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{getBirthdayEmoji(birthday.daysUntil)}</span>
                          <h3 className="font-bold text-lg">{birthday.crewName}</h3>
                          <span className="text-sm px-2 py-1 bg-gray-100 rounded">
                            {birthday.age} years
                          </span>
                        </div>
                        {birthday.birthPlace && (
                          <p className="text-sm text-gray-600 mt-1">
                            From {birthday.birthPlace}
                          </p>
                        )}
                        <p className="text-sm text-gray-500 mt-1">
                          {birthday.birthDate.toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long'
                          })}
                        </p>
                      </div>
                      <div className={`text-right ${
                        birthday.daysUntil === 0 ? 'animate-pulse' : ''
                      }`}>
                        <div className={`text-2xl font-bold ${
                          birthday.daysUntil === 0 
                            ? 'text-pink-600' 
                            : birthday.daysUntil <= 7 
                            ? 'text-yellow-600' 
                            : 'text-blue-600'
                        }`}>
                          {getCountdownMessage(birthday.daysUntil)}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {birthday.daysUntil === 0 ? 'Celebrate now!' : `${birthday.daysUntil} days`}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-4xl mb-4">🎂</div>
                <p className="text-gray-600">No upcoming birthdays found</p>
                <p className="text-sm text-gray-500 mt-2">
                  Add birth dates to crew profiles to see upcoming birthdays
                </p>
              </div>
            )}
            
            {upcomingBirthdays.length > 0 && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-pink-600">
                      {upcomingBirthdays.filter(b => b.daysUntil === 0).length}
                    </div>
                    <div className="text-sm text-gray-600">Today</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-600">
                      {upcomingBirthdays.filter(b => b.daysUntil <= 7 && b.daysUntil > 0).length}
                    </div>
                    <div className="text-sm text-gray-600">This Week</div>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>

        <div className="recent-activity">
          <h2 className="text-2xl font-bold text-primary-dark mb-4">📊 Recent Activity</h2>
          <Card className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600">👥</span>
                  </div>
                  <div>
                    <p className="font-medium">Crew Management</p>
                    <p className="text-sm text-gray-600">Total crew members</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">{stats.totalCrews}</p>
                  <p className="text-xs text-green-600">Active</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-green-600">📋</span>
                  </div>
                  <div>
                    <p className="font-medium">Assignments</p>
                    <p className="text-sm text-gray-600">Total active projects</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">{stats.totalAssignments}</p>
                  <p className="text-xs text-blue-600">Ongoing</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                    <span className="text-yellow-600">🎂</span>
                  </div>
                  <div>
                    <p className="font-medium">Birthdays This Month</p>
                    <p className="text-sm text-gray-600">Celebrations</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">
                    {upcomingBirthdays.filter(b => {
                      const today = new Date();
                      return b.birthDate.getMonth() === today.getMonth();
                    }).length}
                  </p>
                  <p className="text-xs text-pink-600">This month</p>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="text-purple-600">👤</span>
                  </div>
                  <div>
                    <p className="font-medium">System Users</p>
                    <p className="text-sm text-gray-600">Active accounts</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">{stats.totalUsers}</p>
                  <p className="text-xs text-purple-600">Logged in</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* LEADERBOARD SECTION */}
      <div className="leaderboard-section mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-primary-dark">🏆 Top 10 Most Active Crew</h2>
          <button 
            onClick={refreshLeaderboard}
            disabled={leaderboardLoading}
            className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {leaderboardLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                Loading...
              </>
            ) : (
              <>
                🔄 Refresh
              </>
            )}
          </button>
        </div>
        
        <Card className="p-6">
          {leaderboardLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading leaderboard...</p>
            </div>
          ) : leaderboardCrews.length > 0 ? (
            <>
              <div className="space-y-4">
                {leaderboardCrews.map((crew, index) => (
                  <div 
                    key={crew.crewId} 
                    className="p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors duration-200 leaderboard-item"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`rank-badge w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-r ${getRankColor(index)} text-white shadow-md`}>
                          <span className="font-bold text-lg">{getRankEmoji(index)}</span>
                        </div>
                        
                        <div className="crew-info">
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-lg">{crew.crewName}</h3>
                            <span className="text-sm px-2 py-1 bg-gray-100 rounded">
                              Gen {crew.generation}
                            </span>
                          </div>
                          
                          {crew.recentAssignments.length > 0 && (
                            <div className="mt-2">
                              <p className="text-sm text-gray-600 mb-1">Recent assignments:</p>
                              <div className="flex flex-wrap gap-2">
                                {crew.recentAssignments.map((assignment, idx) => (
                                  <span 
                                    key={idx}
                                    className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors cursor-help"
                                    title={`${assignment.assignmentName} (${assignment.jobRoles.join(', ')})`}
                                  >
                                    {assignment.assignmentName.length > 20 
                                      ? `${assignment.assignmentName.substring(0, 20)}...`
                                      : assignment.assignmentName
                                    }
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="assignment-count text-right">
                        <div className="text-3xl font-bold text-primary-dark">
                          {crew.totalAssignments}
                        </div>
                        <div className="text-sm text-gray-600">
                          {crew.totalAssignments === 1 ? 'assignment' : 'assignments'}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          Last: {crew.recentAssignments[0] ? 
                            new Date(convertToDate(crew.recentAssignments[0].createdAt) || '').toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short'
                            })
                            : 'N/A'
                          }
                        </div>
                      </div>
                    </div>
                    
                    {leaderboardCrews.length > 0 && (
                      <div className="mt-3">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full bg-gradient-to-r ${getRankColor(index)}`}
                            style={{
                              width: `${(crew.totalAssignments / leaderboardCrews[0].totalAssignments) * 100}%`
                            }}
                          ></div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              
              <div className="mt-6 pt-6 border-t border-gray-200 leaderboard-stats">
                <h3 className="font-bold text-lg mb-4">📈 Leaderboard Stats</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-3 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg">
                    <div className="text-2xl font-bold text-yellow-700">
                      {leaderboardCrews[0]?.totalAssignments || 0}
                    </div>
                    <div className="text-sm font-medium text-yellow-800">Top Crew</div>
                    <div className="text-xs text-yellow-600 mt-1">{leaderboardCrews[0]?.crewName || 'None'}</div>
                  </div>
                  <div className="text-center p-3 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg">
                    <div className="text-2xl font-bold text-gray-700">
                      {leaderboardCrews.length > 1 ? leaderboardCrews[1].totalAssignments : 0}
                    </div>
                    <div className="text-sm font-medium text-gray-800">2nd Place</div>
                    <div className="text-xs text-gray-600 mt-1">{leaderboardCrews[1]?.crewName || 'None'}</div>
                  </div>
                  <div className="text-center p-3 bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg">
                    <div className="text-2xl font-bold text-orange-700">
                      {leaderboardCrews.length > 2 ? leaderboardCrews[2].totalAssignments : 0}
                    </div>
                    <div className="text-sm font-medium text-orange-800">3rd Place</div>
                    <div className="text-xs text-orange-600 mt-1">{leaderboardCrews[2]?.crewName || 'None'}</div>
                  </div>
                  <div className="text-center p-3 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
                    <div className="text-2xl font-bold text-blue-700">
                      {Math.round(leaderboardCrews.reduce((sum, crew) => sum + crew.totalAssignments, 0) / Math.max(leaderboardCrews.length, 1))}
                    </div>
                    <div className="text-sm font-medium text-blue-800">Average</div>
                    <div className="text-xs text-blue-600 mt-1">Per crew</div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">📊</div>
              <p className="text-gray-600">No assignment data available yet</p>
              <p className="text-sm text-gray-500 mt-2">
                Assignments will appear here once crew members are assigned to tasks
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;