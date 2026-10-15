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
List<Object> points=list(d.get("points"));long[] dist=new long[points.size()];for(int i=0;i<dist.length;i++){long[] xy=arr(points.get(i));dist[i]=xy[0]*xy[0]+xy[1]*xy[1];}PriorityQueue<Integer> q=new PriorityQueue<>((a,b)->dist[a]==dist[b]?Integer.compare(b,a):Long.compare(dist[b],dist[a]));int k=(int)num(d.get("k"));for(int i=0;i<dist.length;i++){q.add(i);if(q.size()>k)q.remove();}List<Object> out=new ArrayList<>();while(!q.isEmpty())out.add(q.remove());return out;
    }
}
