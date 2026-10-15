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
String s=str(d.get("digits"));List<Object> out=new ArrayList<>();if(s.isEmpty())return out;String[] keys={"","","abc","def","ghi","jkl","mno","pqrs","tuv","wxyz"};class DFS{void go(int i,String prefix){if(i==s.length()){out.add(prefix);return;}for(char c:keys[s.charAt(i)-'0'].toCharArray())go(i+1,prefix+c);}}new DFS().go(0,"");return out;
    }
}
