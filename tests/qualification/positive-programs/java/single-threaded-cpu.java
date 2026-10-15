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
List<Object> tasks=list(d.get("tasks"));List<long[]> arrivals=new ArrayList<>();for(int i=0;i<tasks.size();i++){Map<String,Object> t=obj(tasks.get(i));arrivals.add(new long[]{num(t.get("enqueue")),num(t.get("duration")),i});}arrivals.sort((a,b)->a[0]==b[0]?Long.compare(a[2],b[2]):Long.compare(a[0],b[0]));PriorityQueue<long[]> q=new PriorityQueue<>((a,b)->a[1]==b[1]?Long.compare(a[2],b[2]):Long.compare(a[1],b[1]));long time=0;int i=0;List<Object> out=new ArrayList<>();while(i<arrivals.size()||!q.isEmpty()){if(q.isEmpty())time=Math.max(time,arrivals.get(i)[0]);while(i<arrivals.size()&&arrivals.get(i)[0]<=time)q.add(arrivals.get(i++));long[] t=q.remove();time+=t[1];out.add(t[2]);}return out;
    }
}
