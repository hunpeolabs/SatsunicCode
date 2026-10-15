import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static class DSU{int[] p,size;DSU(int n){p=new int[n];size=new int[n];for(int i=0;i<n;i++){p[i]=i;size[i]=1;}}int find(int x){while(x!=p[x]){p[x]=p[p[x]];x=p[x];}return x;}boolean union(int a,int b){a=find(a);b=find(b);if(a==b)return false;if(size[a]<size[b]){int t=a;a=b;b=t;}p[b]=a;size[a]+=size[b];return true;}}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<Object> accounts=list(d.get("accounts"));DSU sets=new DSU(accounts.size());Map<String,Integer> owners=new HashMap<>();for(int i=0;i<accounts.size();i++)for(Object raw:list(obj(accounts.get(i)).get("emails"))){String email=str(raw);Integer old=owners.putIfAbsent(email,i);if(old!=null)sets.union(i,old);}Map<Integer,TreeSet<String>> groups=new LinkedHashMap<>();Map<Integer,String> names=new HashMap<>();for(int i=0;i<accounts.size();i++){int root=sets.find(i);Map<String,Object> a=obj(accounts.get(i));names.putIfAbsent(root,str(a.get("name")));TreeSet<String> emails=groups.computeIfAbsent(root,k->new TreeSet<>());for(Object e:list(a.get("emails")))emails.add(str(e));}List<Map<String,Object>> out=new ArrayList<>();for(var e:groups.entrySet())out.add(Map.of("name",names.get(e.getKey()),"emails",new ArrayList<>(e.getValue())));out.sort((a,b)->{int c=str(a.get("name")).compareTo(str(b.get("name")));return c!=0?c:str(list(a.get("emails")).get(0)).compareTo(str(list(b.get("emails")).get(0)));});return out;
    }
}
