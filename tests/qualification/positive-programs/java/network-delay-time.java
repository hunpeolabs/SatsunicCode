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
int n=(int)num(d.get("n")),start=(int)num(d.get("start"))-1;List<List<long[]>> a=new ArrayList<>();for(int i=0;i<n;i++)a.add(new ArrayList<>());for(Object raw:list(d.get("times"))){long[] e=arr(raw);a.get((int)e[0]-1).add(new long[]{e[1]-1,e[2]});}long[] dist=new long[n];Arrays.fill(dist,Long.MAX_VALUE);dist[start]=0;PriorityQueue<long[]> q=new PriorityQueue<>(Comparator.comparingLong(x->x[0]));q.add(new long[]{0,start});while(!q.isEmpty()){long[] t=q.remove();int u=(int)t[1];if(t[0]!=dist[u])continue;for(long[] e:a.get(u)){int v=(int)e[0];long next=t[0]+e[1];if(next<dist[v]){dist[v]=next;q.add(new long[]{next,v});}}}long best=0;for(long x:dist){if(x==Long.MAX_VALUE)return -1;best=Math.max(best,x);}return best;
    }
}
