import {beforeEach,describe,expect,it,vi} from 'vitest';
import {getWorkspaceData,type WorkspaceSlice} from '../../app/server/queries/workspace';
import {requireAuth} from '../../app/server/auth';
import {createClient} from '../../app/server/db/supabase/server';
vi.mock('../../app/server/auth',()=>({requireAuth:vi.fn()}));
vi.mock('../../app/server/db/supabase/server',()=>({createClient:vi.fn()}));
const req=new Request('https://hyfe.example/app');
let from:ReturnType<typeof vi.fn>;
function setup(roles:string[]=[]){vi.mocked(requireAuth).mockResolvedValue({user:{id:'verified'},profile:{display_name:'A',role_grants:roles.map(role=>({role,revoked_at:null}))},error:null} as never);const result={data:[],error:null,count:0};from=vi.fn(()=>{const builder={then:(resolve:(value:typeof result)=>void)=>Promise.resolve(result).then(resolve),select:vi.fn(),eq:vi.fn(),is:vi.fn(),order:vi.fn(),limit:vi.fn()};for(const meth of ['select','eq','is','order','limit'] as const)builder[meth].mockReturnValue(builder);return builder});vi.mocked(createClient).mockReturnValue({from} as never);}
beforeEach(()=>vi.clearAllMocks());
describe('workspace query budget',()=>{
 it.each([['events','registrations'],['teams','team_members'],['judges','event_judge_assignments'],['notifications','notifications']])('requests only %s records',async(slice,table)=>{setup();await getWorkspaceData(req,[slice as WorkspaceSlice]);expect(from.mock.calls.map(c=>c[0])).toEqual([table]);});
 it('does not request owned events without an active organizer grant',async()=>{setup();await getWorkspaceData(req,['owned']);expect(from).not.toHaveBeenCalled();});
 it('retains full authorized organizer dashboard data',async()=>{setup(['organizer']);await getWorkspaceData(req);expect(from.mock.calls.map(c=>c[0])).toEqual(['registrations','events','team_members','event_judge_assignments','notifications']);});
 it('loads only event and team records for team composition',async()=>{setup();await getWorkspaceData(req,['events','teams']);expect(from.mock.calls.map(c=>c[0])).toEqual(['registrations','team_members']);});
});
