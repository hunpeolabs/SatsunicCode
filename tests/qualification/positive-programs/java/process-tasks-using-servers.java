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
long[] w=arr(d.get("weights")),tasks=arr(d.get("tasks"));PriorityQueue<Integer> idle=new PriorityQueue<>((a,b)->w[a]==w[b]?Integer.compare(a,b):Long.compare(w[a],w[b]));for(int i=0;i<w.length;i++)idle.add(i);PriorityQueue<long[]> busy=new PriorityQueue<>((a,b)->a[0]==b[0]?Long.compare(a[1],b[1]):Long.compare(a[0],b[0]));long time=0;List<Object> out=new ArrayList<>();for(int i=0;i<tasks.length;i++){time=Math.max(time,i);while(!busy.isEmpty()&&busy.peek()[0]<=time)idle.add((int)busy.remove()[1]);if(idle.isEmpty()){time=busy.peek()[0];while(!busy.isEmpty()&&busy.peek()[0]<=time)idle.add((int)busy.remove()[1]);}int server=idle.remove();out.add(server);busy.add(new long[]{time+tasks[i],server});}return out;
    }
}
