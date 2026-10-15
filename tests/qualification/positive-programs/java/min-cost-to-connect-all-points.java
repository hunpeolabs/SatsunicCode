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
List<Object> raw=list(d.get("points"));int n=raw.size();long[][] a=new long[n][];for(int i=0;i<n;i++)a[i]=arr(raw.get(i));long[] dist=new long[n];Arrays.fill(dist,Long.MAX_VALUE);if(n==0)return 0;dist[0]=0;boolean[] used=new boolean[n];long total=0;for(int i=0;i<n;i++){int u=-1;for(int j=0;j<n;j++)if(!used[j]&&(u<0||dist[j]<dist[u]))u=j;used[u]=true;total+=dist[u];for(int v=0;v<n;v++)if(!used[v])dist[v]=Math.min(dist[v],Math.abs(a[u][0]-a[v][0])+Math.abs(a[u][1]-a[v][1]));}return total;
    }
}
