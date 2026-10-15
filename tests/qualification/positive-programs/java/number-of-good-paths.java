import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static List<List<Integer>> adj(int n,Object raw,boolean directed){List<List<Integer>> a=new ArrayList<>();for(int i=0;i<n;i++)a.add(new ArrayList<>());for(Object x:list(raw)){long[] e=arr(x);a.get((int)e[0]).add((int)e[1]);if(!directed)a.get((int)e[1]).add((int)e[0]);}return a;}static class DSU{int[] p,size;DSU(int n){p=new int[n];size=new int[n];for(int i=0;i<n;i++){p[i]=i;size[i]=1;}}int find(int x){while(x!=p[x]){p[x]=p[p[x]];x=p[x];}return x;}boolean union(int a,int b){a=find(a);b=find(b);if(a==b)return false;if(size[a]<size[b]){int t=a;a=b;b=t;}p[b]=a;size[a]+=size[b];return true;}}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long[] values=arr(d.get("values"));int n=values.length;List<List<Integer>> a=adj(n,d.get("edges"),false);DSU sets=new DSU(n);TreeMap<Long,List<Integer>> groups=new TreeMap<>();for(int i=0;i<n;i++)groups.computeIfAbsent(values[i],k->new ArrayList<>()).add(i);long count=n;for(var group:groups.entrySet()){for(int u:group.getValue())for(int v:a.get(u))if(values[v]<=group.getKey())sets.union(u,v);Map<Integer,Long> counts=new HashMap<>();for(int u:group.getValue())counts.merge(sets.find(u),1L,Long::sum);for(long c:counts.values())count+=c*(c-1)/2;}return count;
    }
}
