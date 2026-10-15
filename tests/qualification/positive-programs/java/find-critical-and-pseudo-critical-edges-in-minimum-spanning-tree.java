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
int n=(int)num(d.get("n"));List<Object> raw=list(d.get("edges"));long[][] edges=new long[raw.size()][];Integer[] order=new Integer[edges.length];for(int i=0;i<edges.length;i++){edges[i]=arr(raw.get(i));order[i]=i;}Arrays.sort(order,(a,b)->edges[a][2]==edges[b][2]?Integer.compare(a,b):Long.compare(edges[a][2],edges[b][2]));class MST{long cost(int skip,int force){DSU sets=new DSU(n);long sum=0;int count=0;if(force>=0){long[] e=edges[force];sets.union((int)e[0],(int)e[1]);sum=e[2];count++;}for(int i:order)if(i!=skip&&i!=force&&sets.union((int)edges[i][0],(int)edges[i][1])){sum+=edges[i][2];count++;}return count==n-1?sum:Long.MAX_VALUE;}}MST mst=new MST();long base=mst.cost(-1,-1);List<Integer> critical=new ArrayList<>(),pseudo=new ArrayList<>();for(int i=0;i<edges.length;i++)if(mst.cost(i,-1)>base)critical.add(i);else if(mst.cost(-1,i)==base)pseudo.add(i);return Map.of("critical",critical,"pseudoCritical",pseudo);
    }
}
