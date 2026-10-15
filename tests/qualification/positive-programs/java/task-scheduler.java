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
Map<String,Integer> counts=new HashMap<>();List<Object> tasks=list(d.get("tasks"));for(Object t:tasks)counts.merge(str(t),1,Integer::sum);int max=0,ties=0;for(int c:counts.values()){if(c>max){max=c;ties=1;}else if(c==max)ties++;}return max==0?0L:Math.max(tasks.size(),(max-1)*(num(d.get("cooldown"))+1)+ties);
    }
}
