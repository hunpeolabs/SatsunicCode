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
int n=(int)num(d.get("n"));DSU sets=new DSU(n);List<Object> roads=list(d.get("roads"));for(Object raw:roads){long[] e=arr(raw);sets.union((int)e[0]-1,(int)e[1]-1);}long best=Long.MAX_VALUE;for(Object raw:roads){long[] e=arr(raw);if(sets.find((int)e[0]-1)==sets.find(0))best=Math.min(best,e[2]);}return best;
    }
}
