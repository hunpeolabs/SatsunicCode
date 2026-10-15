import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
int n=(int)num(d.get("n"));long[] dist=new long[n];Arrays.fill(dist,Long.MAX_VALUE);dist[(int)num(d.get("src"))]=0;for(int step=0;step<=num(d.get("k"));step++){long[] next=dist.clone();for(Object raw:list(d.get("flights"))){long[] e=arr(raw);int u=(int)e[0],v=(int)e[1];if(dist[u]!=Long.MAX_VALUE)next[v]=Math.min(next[v],dist[u]+e[2]);}dist=next;}long result=dist[(int)num(d.get("dst"))];return result==Long.MAX_VALUE?-1:result;
    }
}
