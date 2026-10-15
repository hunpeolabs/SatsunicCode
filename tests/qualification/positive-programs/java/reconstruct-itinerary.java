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
Map<String,PriorityQueue<String>> a=new HashMap<>();for(Object raw:list(d.get("tickets"))){List<Object> e=list(raw);a.computeIfAbsent(str(e.get(0)),k->new PriorityQueue<>()).add(str(e.get(1)));}Deque<String> stack=new ArrayDeque<>();List<String> out=new ArrayList<>();stack.push("JFK");while(!stack.isEmpty()){PriorityQueue<String> q=a.get(stack.peek());if(q!=null&&!q.isEmpty())stack.push(q.remove());else out.add(stack.pop());}Collections.reverse(out);return out;
    }
}
